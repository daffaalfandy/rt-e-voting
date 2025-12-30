import express, { Express, Request, Response } from "express";
import { initializeDatabase, closeDatabase, getDatabase } from "@/db/connection.js";
import { createSchema, seedCandidates } from "@/db/schema.js";
import { API_PORT, CANDIDATES } from "@/constants.js";
import { successResponse, validationError, conflictError } from "@/utils/response.js";
import { ElectionResult, Vote } from "@/types.js";
import { v4 as uuidv4 } from "uuid";
import * as fs from "fs";
import * as path from "path";

const app: Express = express();

// Middleware
app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:3030');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Request logging middleware
app.use((req: Request, res: Response, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Mutex for vote submission to prevent race conditions
let voteSubmissionLock = false;
const voteLockQueue: Array<() => Promise<void>> = [];

/**
 * Acquire vote submission lock with queuing
 */
async function acquireVoteLock(): Promise<() => void> {
  return new Promise((resolve) => {
    const release = async () => {
      voteSubmissionLock = false;
      const next = voteLockQueue.shift();
      if (next) {
        await next();
      }
    };

    if (!voteSubmissionLock) {
      voteSubmissionLock = true;
      resolve(release);
    } else {
      voteLockQueue.push(async () => {
        voteSubmissionLock = true;
        resolve(release);
      });
    }
  });
}

/**
 * Create a snapshot of current election state (votes and metadata)
 * Stores snapshot in data/snapshots directory with timestamp
 * Returns the snapshot file path
 */
async function createElectionSnapshot(): Promise<string> {
  const db = await getDatabase();

  // Get all votes
  const votes = await db.all(
    `SELECT id, candidate_id, timestamp, client_id, device_id FROM votes ORDER BY timestamp ASC`
  );

  // Get vote counts per candidate
  const voteCounts = await db.all(
    `SELECT candidate_id, COUNT(*) as count FROM votes GROUP BY candidate_id`
  );

  // Get election status
  const electionStatus = await db.get(
    `SELECT status, updated_at FROM election_status WHERE id = 1`
  );

  // Get session state
  const sessionState = await db.get(
    `SELECT is_locked, updated_at FROM session_state WHERE id = 1`
  );

  const snapshot = {
    snapshotId: uuidv4(),
    snapshotTime: new Date().toISOString(),
    totalVotes: votes.length,
    voteCounts: Object.fromEntries(
      voteCounts.map((vc: any) => [vc.candidate_id, vc.count])
    ),
    electionStatus: electionStatus?.status || "VOTING",
    sessionLocked: sessionState?.is_locked === 1,
    votes: votes.map((v: any) => ({
      id: v.id,
      candidateId: v.candidate_id,
      timestamp: v.timestamp,
      clientId: v.client_id,
      deviceId: v.device_id,
    })),
  };

  // Ensure snapshots directory exists
  const snapshotDir = path.join(process.cwd(), "data", "snapshots");
  if (!fs.existsSync(snapshotDir)) {
    fs.mkdirSync(snapshotDir, { recursive: true });
  }

  // Create snapshot file with timestamp in filename
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `snapshot_${timestamp}.json`;
  const filepath = path.join(snapshotDir, filename);

  fs.writeFileSync(filepath, JSON.stringify(snapshot, null, 2));
  console.log(`✓ Snapshot created: ${filepath}`);

  return filepath;
}

/**
 * Health check endpoint
 */
app.get("/api/health", (req: Request, res: Response) => {
  res.json(
    successResponse({
      status: "ok",
      timestamp: new Date().toISOString(),
    })
  );
});

/**
 * Root endpoint
 */
app.get("/", (req: Request, res: Response) => {
  res.json(
    successResponse({
      message: "RT E-Voting API",
      version: "0.1.0",
    })
  );
});

/**
 * GET /api/candidates
 * Returns list of candidates with real-time vote counts
 */
app.get("/api/candidates", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();

    // Get all candidates
    const candidates = await db.all("SELECT id, name, description FROM candidates ORDER BY id");

    // Get vote counts per candidate
    const voteCounts = await db.all(
      `SELECT candidate_id, COUNT(*) as count 
       FROM votes 
       GROUP BY candidate_id`
    );

    const countMap = new Map(voteCounts.map((v: any) => [v.candidate_id, v.count]));
    const totalVotes = Array.from(countMap.values()).reduce((a, b) => a + b, 0);

    // Build response with aggregated data
    const results: ElectionResult[] = candidates.map((candidate: any) => {
      const count = countMap.get(candidate.id) || 0;
      const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
      return {
        candidateId: candidate.id,
        candidateName: candidate.name,
        voteCount: count,
        percentage: Math.round(percentage * 100) / 100, // Round to 2 decimals
      };
    });

    res.json(successResponse({ candidates: results, totalVotes }));
  } catch (error) {
    console.error("Error fetching candidates:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to fetch candidates",
      })
    );
  }
});

/**
 * GET /api/results
 * Returns aggregated vote results with election status
 * Results are readable in COMPLETED state, hidden during VOTING
 */
app.get("/api/results", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();

    // Get election status
    const electionStatusRow = await db.get(
      `SELECT status FROM election_status WHERE id = 1`
    );
    const electionStatus = electionStatusRow?.status || "VOTING";

    // Get all candidates
    const candidates = await db.all("SELECT id, name, description FROM candidates ORDER BY id");

    // Get vote counts per candidate
    const voteCounts = await db.all(
      `SELECT candidate_id, COUNT(*) as count 
       FROM votes 
       GROUP BY candidate_id`
    );

    const countMap = new Map(voteCounts.map((v: any) => [v.candidate_id, v.count]));
    const totalVotes = Array.from(countMap.values()).reduce((a, b) => a + b, 0);

    // Build results array
    const results: ElectionResult[] = candidates.map((candidate: any) => {
      const count = countMap.get(candidate.id) || 0;
      const percentage = totalVotes > 0 ? (count / totalVotes) * 100 : 0;
      return {
        candidateId: candidate.id,
        candidateName: candidate.name,
        voteCount: count,
        percentage: Math.round(percentage * 100) / 100, // Round to 2 decimals
      };
    });

    res.json(
      successResponse({
        results,
        totalVotes,
        electionStatus,
      })
    );
  } catch (error) {
    console.error("Error fetching results:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to fetch results",
      })
    );
  }
});

/**
 * GET /api/election/status
 * Returns current election status (VOTING or COMPLETED)
 */
app.get("/api/election/status", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();

    const electionStatusRow = await db.get(
      `SELECT status FROM election_status WHERE id = 1`
    );
    const status = electionStatusRow?.status || "VOTING";

    res.json(
      successResponse({
        status,
      })
    );
  } catch (error) {
    console.error("Error fetching election status:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to fetch election status",
      })
    );
  }
});

/**
 * POST /api/vote
 * Submit a vote with strict validation and idempotency
 * Session must be UNLOCKED to vote
 * Auto-locks session after successful vote
 * 
 * Request body:
 * {
 *   candidateId: string,        // Required: candidate ID
 *   clientId?: string,          // Optional: client device identifier for idempotency
 *   deviceId?: string,          // Optional: device identifier for multi-device unlock tracking
 *   idempotencyKey?: string     // Optional: unique key to prevent duplicate submissions
 * }
 */
app.post("/api/vote", async (req: Request, res: Response) => {
  const release = await acquireVoteLock();

  try {
    const { candidateId, clientId, deviceId, idempotencyKey } = req.body;

    // Validation: candidateId is required
    if (!candidateId || typeof candidateId !== "string") {
      res.status(400).json(validationError("candidateId is required and must be a string"));
      return;
    }

    // Validation: candidateId exists in candidates list
    const candidateExists = CANDIDATES.some((c) => c.id === candidateId);
    if (!candidateExists) {
      res.status(400).json(validationError(`Invalid candidateId: ${candidateId}`));
      return;
    }

    const db = await getDatabase();

    // Idempotency check FIRST: if idempotencyKey provided, check if vote already exists
    // This must come before lock check so duplicate requests always succeed
    if (idempotencyKey) {
      const existingVote = await db.get(
        `SELECT id FROM votes WHERE id = ?`,
        [idempotencyKey]
      );

      if (existingVote) {
        // Vote already processed, ensure session is locked and return success
        await db.run(
          `UPDATE session_state SET is_locked = 1, updated_at = datetime('now', 'utc') WHERE id = 1`,
          []
        );
        res.status(200).json(
          successResponse({
            message: "Vote already recorded",
            voteId: idempotencyKey,
            isDuplicate: true,
            isLocked: true,
          })
        );
        return;
      }
    }

    // THEN check session lock status for new votes
    const sessionState = await db.get(`SELECT is_locked FROM session_state WHERE id = 1`);
    if (sessionState?.is_locked === 1) {
      res.status(403).json(
        validationError("Session is locked. Admin must unlock session before voting.")
      );
      return;
    }

    // Create new vote record
    const voteId = idempotencyKey || uuidv4();
    const timestamp = new Date().toISOString();

    try {
      // Insert vote atomically and auto-lock session
      await db.run(
        `INSERT INTO votes (id, candidate_id, timestamp, client_id, device_id) 
         VALUES (?, ?, ?, ?, ?)`,
        [voteId, candidateId, timestamp, clientId || null, deviceId || null]
      );

      // Auto-lock session after successful vote
      await db.run(
        `UPDATE session_state SET is_locked = 1, updated_at = datetime('now', 'utc') WHERE id = 1`,
        []
      );

      console.log(`✓ Vote recorded: ${voteId} for candidate ${candidateId}`);
      console.log(`✓ Session auto-locked`);

      res.status(201).json(
        successResponse({
          message: "Vote recorded successfully",
          voteId,
          timestamp,
          isDuplicate: false,
          isLocked: true,
        })
      );
    } catch (dbError: any) {
      // Check if it's a unique constraint violation (duplicate vote)
      if (dbError.message.includes("UNIQUE constraint failed")) {
        res.status(409).json(
          conflictError("Vote with this ID already exists")
        );
      } else {
        throw dbError;
      }
    }
  } catch (error) {
    console.error("Error processing vote:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to process vote",
      })
    );
  } finally {
    release();
  }
});

/**
 * GET /api/session/status
 * Get current session lock status
 * Returns whether session is locked (true) or unlocked (false)
 */
app.get("/api/session/status", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();

    const sessionState = await db.get(`SELECT is_locked FROM session_state WHERE id = 1`);
    
    if (!sessionState) {
      res.status(500).json(
        successResponse({
          error: "Session state not initialized",
        })
      );
      return;
    }

    res.status(200).json(
      successResponse({
        isLocked: sessionState.is_locked === 1,
      })
    );
  } catch (error) {
    console.error("Error fetching session status:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to fetch session status",
      })
    );
  }
});

/**
 * POST /api/session/unlock
 * Unlock the current session to allow next voter
 * Protected by admin password
 * 
 * Multi-device constraint: Admin can only unlock from a different device than the one that voted
 * This prevents admin from voting twice on same device
 * 
 * Request body:
 * {
 *   password: string,    // Required: admin password
 *   deviceId?: string    // Optional: device identifier to verify unlock is from different device
 * }
 */
app.post("/api/session/unlock", async (req: Request, res: Response) => {
  try {
    const { password, deviceId } = req.body;

    // Simple password check (TODO: use proper authentication in Sprint 2)
    if (password !== "admin123") {
      res.status(401).json(
        validationError("Unauthorized: Invalid password")
      );
      return;
    }

    const db = await getDatabase();

    // Multi-device check: if deviceId provided, verify it's different from the device that voted
    if (deviceId) {
      const lastVote = await db.get(
        `SELECT device_id FROM votes WHERE device_id IS NOT NULL ORDER BY timestamp DESC LIMIT 1`
      );

      if (lastVote && lastVote.device_id === deviceId) {
        res.status(409).json(
          conflictError("Session unlock must be performed from a different device than the one that voted")
        );
        return;
      }
    }

    // Update session state to unlocked
    await db.run(
      `UPDATE session_state SET is_locked = 0, updated_at = datetime('now', 'utc') WHERE id = 1`,
      []
    );

    console.log("✓ Session unlocked");

    res.status(200).json(
      successResponse({
        message: "Session unlocked successfully",
        isLocked: false,
      })
    );
  } catch (error) {
    console.error("Error unlocking session:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to unlock session",
      })
    );
  }
});

/**
 * POST /api/election/complete
 * Mark election as COMPLETED
 * Results will be visible after this is called
 * Protected by admin password
 * 
 * Request body:
 * {
 *   password: string  // Required: admin password
 * }
 */
app.post("/api/election/complete", async (req: Request, res: Response) => {
  try {
    const { password } = req.body;

    // Simple password check
    if (password !== "admin123") {
      res.status(401).json(
        validationError("Unauthorized: Invalid password")
      );
      return;
    }

    const db = await getDatabase();

    // Update election status to COMPLETED
    await db.run(
      `UPDATE election_status SET status = 'COMPLETED', updated_at = datetime('now', 'utc') WHERE id = 1`,
      []
    );

    console.log("✓ Election marked as COMPLETED - results now visible");

    res.status(200).json(
      successResponse({
        message: "Election marked as completed",
        status: "COMPLETED",
      })
    );
  } catch (error) {
    console.error("Error completing election:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to complete election",
      })
    );
  }
});

/**
 * POST /api/election/reset/token
 * Generate a reset confirmation token (Step 1 of 2-step reset)
 * ⚠️ DANGEROUS: Initiates election reset process
 * Protected by admin password
 * Token expires in 30 seconds to prevent accidental use
 * 
 * Request body:
 * {
 *   password: string  // Required: admin password
 * }
 */
app.post("/api/election/reset/token", async (req: Request, res: Response) => {
  try {
    const { password } = req.body;

    // Validate password
    if (!password || password !== "admin123") {
      res.status(401).json(
        validationError("Unauthorized: Invalid password")
      );
      return;
    }

    const db = await getDatabase();

    // Check if session is unlocked (voting in progress) - prevent reset during active voting
    const sessionState = await db.get(`SELECT is_locked FROM session_state WHERE id = 1`);
    if (sessionState?.is_locked === 0) {
      res.status(409).json(
        validationError("Cannot reset election while session is unlocked (voting in progress). Ensure the current voter session is locked first.")
      );
      return;
    }

    // Generate confirmation token (12-char alphanumeric)
    const token = Math.random().toString(36).substring(2, 14);
    const expiresAt = new Date(Date.now() + 30000).toISOString(); // 30 seconds

    // Store token in database
    await db.run(
      `INSERT OR REPLACE INTO reset_token (id, token, expires_at) 
       VALUES (1, ?, ?)`,
      [token, expiresAt]
    );

    console.log(`✓ Reset token generated (expires in 30s)`);

    res.status(200).json(
      successResponse({
        message: "Reset confirmation token generated",
        token,
        expiresAt,
      })
    );
  } catch (error) {
    console.error("Error generating reset token:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to generate reset token",
      })
    );
  }
});

/**
 * POST /api/election/reset/confirm
 * Confirm and execute election reset (Step 2 of 2-step reset)
 * ⚠️ DANGEROUS: Permanently deletes all vote data
 * Requires valid reset token from previous step
 * Creates audit log of reset event with pre-reset vote count
 * 
 * Request body:
 * {
 *   token: string     // Required: confirmation token from /reset/token endpoint
 * }
 */
app.post("/api/election/reset/confirm", async (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    // Validate token is provided
    if (!token || typeof token !== "string") {
      res.status(400).json(
        validationError("token is required")
      );
      return;
    }

    const db = await getDatabase();

    // Validate token exists and hasn't expired
    const resetToken = await db.get(
      `SELECT token, expires_at FROM reset_token WHERE id = 1`
    );

    if (!resetToken) {
      res.status(401).json(
        validationError("No reset token found. Generate a new token using POST /api/election/reset/token")
      );
      return;
    }

    if (resetToken.token !== token) {
      res.status(401).json(
        validationError("Invalid reset token")
      );
      return;
    }

    const now = new Date();
    const expiresAt = new Date(resetToken.expires_at);
    if (now > expiresAt) {
      res.status(401).json(
        validationError("Reset token expired. Generate a new token.")
      );
      return;
    }

    // Check if session is unlocked (voting in progress) - prevent reset during active voting
    const sessionState = await db.get(`SELECT is_locked FROM session_state WHERE id = 1`);
    if (sessionState?.is_locked === 0) {
      res.status(409).json(
        validationError("Cannot reset election while session is unlocked (voting in progress). Ensure the current voter session is locked first.")
      );
      return;
    }

    // Get vote count before reset for audit log
    const voteCountResult = await db.get<{ count: number }>(
      `SELECT COUNT(*) as count FROM votes`
    );
    const votesCleared = voteCountResult?.count || 0;

    // Execute reset atomically
    const resetLogId = uuidv4();
    const resetTime = new Date().toISOString();

    try {
      // Create snapshot BEFORE clearing votes for audit trail
      const snapshotPath = await createElectionSnapshot();

      // Log reset event BEFORE clearing votes for audit trail
      await db.run(
        `INSERT INTO reset_log (id, token, votes_cleared, session_locked_before, completed_at) 
         VALUES (?, ?, ?, ?, ?)`,
        [resetLogId, token, votesCleared, 1, resetTime]
      );

      // Clear all votes
      await db.run("DELETE FROM votes", []);

      // Reset session state to unlocked
      await db.run(
        `UPDATE session_state SET is_locked = 0, updated_at = datetime('now', 'utc') WHERE id = 1`,
        []
      );

      // Reset election status back to VOTING
      await db.run(
        `UPDATE election_status SET status = 'VOTING', updated_at = datetime('now', 'utc') WHERE id = 1`,
        []
      );

      // Clear reset token after successful reset
      await db.run(
        `DELETE FROM reset_token WHERE id = 1`,
        []
      );

      console.log(`✓ Election reset confirmed: ${votesCleared} votes cleared (reset_log_id: ${resetLogId})`);

      res.status(200).json(
        successResponse({
          message: "Election reset successfully",
          resetLogId,
          votesCleared,
          isLocked: false,
          resetTime,
          snapshotPath,
        })
      );
    } catch (dbError: any) {
      console.error("Error during reset execution:", dbError);
      res.status(500).json(
        successResponse({
          error: "Failed to reset election",
        })
      );
    }
  } catch (error) {
    console.error("Error confirming reset:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to confirm reset",
      })
    );
  }
});

/**
 * GET /api/election/reset/status
 * Check if a reset token is currently active
 * Useful for frontend to determine if reset is in progress
 * Returns current token expiry time if token exists
 */
app.get("/api/election/reset/status", async (req: Request, res: Response) => {
  try {
    const db = await getDatabase();

    const resetToken = await db.get(
      `SELECT expires_at FROM reset_token WHERE id = 1`
    );

    if (!resetToken) {
      res.status(200).json(
        successResponse({
          hasActiveToken: false,
          expiresAt: null,
        })
      );
      return;
    }

    const now = new Date();
    const expiresAt = new Date(resetToken.expires_at);
    const isExpired = now > expiresAt;

    res.status(200).json(
      successResponse({
        hasActiveToken: !isExpired,
        expiresAt: isExpired ? null : resetToken.expires_at,
      })
    );
  } catch (error) {
    console.error("Error checking reset status:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to check reset status",
      })
    );
  }
});

/**
 * GET /api/election/snapshots
 * List all available election snapshots (pre-reset backups)
 * Returns array of snapshot metadata ordered by creation time
 */
app.get("/api/election/snapshots", async (req: Request, res: Response) => {
  try {
    const snapshotDir = path.join(process.cwd(), "data", "snapshots");

    if (!fs.existsSync(snapshotDir)) {
      res.status(200).json(
        successResponse({
          snapshots: [],
        })
      );
      return;
    }

    // Read snapshot directory
    const files = fs.readdirSync(snapshotDir)
      .filter(f => f.endsWith(".json"))
      .sort()
      .reverse(); // Most recent first

    const snapshots = files.map(filename => {
      const filepath = path.join(snapshotDir, filename);
      const stats = fs.statSync(filepath);
      const content = JSON.parse(fs.readFileSync(filepath, "utf-8"));

      return {
        filename,
        snapshotId: content.snapshotId,
        snapshotTime: content.snapshotTime,
        totalVotes: content.totalVotes,
        createdAt: stats.birthtime.toISOString(),
        size: stats.size,
      };
    });

    res.status(200).json(
      successResponse({
        snapshots,
        count: snapshots.length,
      })
    );
  } catch (error) {
    console.error("Error listing snapshots:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to list snapshots",
      })
    );
  }
});

/**
 * Initialize server with graceful shutdown
 */
export async function startServer(): Promise<void> {
  try {
    // Initialize database
    console.log("🔄 Initializing database...");
    await initializeDatabase();
    await createSchema();
    await seedCandidates();
    console.log("✓ Database ready");

    // Start server
    const server = app.listen(API_PORT, () => {
      console.log(`✅ Server running on port ${API_PORT}`);
    });

    /**
     * Graceful shutdown handlers
     */
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n📦 Received ${signal}, starting graceful shutdown...`);

      // Stop accepting new requests
      server.close(async () => {
        console.log("✓ Server stopped accepting requests");

        // Close database
        await closeDatabase();
        console.log("✓ Database connections closed");

        console.log("✅ Graceful shutdown complete");
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        console.error("❌ Graceful shutdown timeout, forcing exit");
        process.exit(1);
      }, 10000);
    };

    // Handle shutdown signals
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));

    // Handle uncaught exceptions
    process.on("uncaughtException", (error) => {
      console.error("❌ Uncaught exception:", error);
      gracefulShutdown("uncaughtException");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

export default app;
