import express, { Express, Request, Response } from "express";
import { initializeDatabase, closeDatabase, getDatabase } from "@/db/connection.js";
import { createSchema, seedCandidates } from "@/db/schema.js";
import { API_PORT, CANDIDATES } from "@/constants.js";
import { successResponse, validationError, conflictError } from "@/utils/response.js";
import { ElectionResult, Vote } from "@/types.js";
import { v4 as uuidv4 } from "uuid";

const app: Express = express();

// Middleware
app.use(express.json());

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
 * POST /api/election/reset
 * Reset the entire election (clear all votes)
 * ⚠️ DANGEROUS: This permanently deletes all vote data
 * Protected by admin password
 */
app.post("/api/election/reset", async (req: Request, res: Response) => {
  try {
    const { password } = req.body;

    // Simple password check (TODO: use proper authentication in Sprint 2)
    if (password !== "admin123") {
      res.status(401).json(
        validationError("Unauthorized: Invalid password")
      );
      return;
    }

    const db = await getDatabase();

    // Delete all votes and reset session
    await db.run("DELETE FROM votes", []);
    await db.run(
      `UPDATE session_state SET is_locked = 0, updated_at = datetime('now', 'utc') WHERE id = 1`,
      []
    );
    // Reset election status back to VOTING
    await db.run(
      `UPDATE election_status SET status = 'VOTING', updated_at = datetime('now', 'utc') WHERE id = 1`,
      []
    );

    console.log("✓ Election reset: all votes cleared");

    res.status(200).json(
      successResponse({
        message: "Election reset successfully",
        votesCleared: true,
        isLocked: false,
      })
    );
  } catch (error) {
    console.error("Error resetting election:", error);
    res.status(500).json(
      successResponse({
        error: "Failed to reset election",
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
