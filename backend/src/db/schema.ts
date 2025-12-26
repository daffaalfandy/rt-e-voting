import { getDatabase } from "@/db/connection.js";
import { CANDIDATES } from "@/constants.js";

/**
 * Create schema with integrity constraints
 * - Candidates: immutable lookup table
 * - Votes: append-only with foreign key to candidates
 * - Session: single record for lock state
 */
export async function createSchema(): Promise<void> {
  const db = await getDatabase();

  // Create candidates table (immutable)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS candidates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
  `);

  // Create votes table (append-only)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS votes (
      id TEXT PRIMARY KEY,
      candidate_id TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      client_id TEXT,
      device_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      FOREIGN KEY (candidate_id) REFERENCES candidates(id) ON DELETE RESTRICT
    );
  `);

  // Create index on candidate_id for fast aggregation
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_votes_candidate_id 
    ON votes(candidate_id);
  `);

  // Create index on timestamp for chronological queries
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_votes_timestamp 
    ON votes(timestamp);
  `);

  // Create session state table (single record)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS session_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      is_locked INTEGER NOT NULL DEFAULT 0,
      last_unlock_time TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
  `);

  // Create election status table (single record)
  // Tracks if election is in VOTING or COMPLETED state
  await db.exec(`
    CREATE TABLE IF NOT EXISTS election_status (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      status TEXT NOT NULL DEFAULT 'VOTING' CHECK (status IN ('VOTING', 'COMPLETED')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
  `);

  // Create reset token tracking table (single record)
  // Stores temporary token for two-step reset confirmation
  await db.exec(`
    CREATE TABLE IF NOT EXISTS reset_token (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      token TEXT UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
      expires_at TEXT NOT NULL
    );
  `);

  // Create reset log table (append-only)
  // Audits all reset events with metadata
  await db.exec(`
    CREATE TABLE IF NOT EXISTS reset_log (
      id TEXT PRIMARY KEY,
      token TEXT,
      votes_cleared INTEGER NOT NULL,
      session_locked_before INTEGER NOT NULL,
      completed_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
    );
  `);

  // Create index on reset_log timestamp for chronological queries
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_reset_log_completed_at 
    ON reset_log(completed_at);
  `);

  // Initialize session state if not exists
  await db.run(
    `
    INSERT OR IGNORE INTO session_state (id, is_locked) 
    VALUES (1, 0);
    `,
    []
  );

  // Initialize election status if not exists
  await db.run(
    `
    INSERT OR IGNORE INTO election_status (id, status) 
    VALUES (1, 'VOTING');
    `,
    []
  );

  console.log("✓ Schema created successfully");
}

/**
 * Seed candidates (idempotent)
 */
export async function seedCandidates(): Promise<void> {
  const db = await getDatabase();

  for (const candidate of CANDIDATES) {
    await db.run(
      `
      INSERT OR IGNORE INTO candidates (id, name, description) 
      VALUES (?, ?, ?);
      `,
      [candidate.id, candidate.name, candidate.description]
    );
  }

  console.log(`✓ Seeded ${CANDIDATES.length} candidates`);
}

/**
 * Verify schema integrity
 */
export async function verifySchema(): Promise<boolean> {
  try {
    const db = await getDatabase();

    // Check candidates table
    const candidatesCount = await db.get<{ count: number }>(
      "SELECT COUNT(*) as count FROM candidates;"
    );
    if (!candidatesCount || candidatesCount.count === 0) {
      console.warn("⚠ Candidates table is empty");
      return false;
    }

    // Check foreign key constraints are enabled
    const fkStatus = await db.get<{ foreign_keys: number }>(
      "PRAGMA foreign_keys;"
    );
    if (!fkStatus || fkStatus.foreign_keys === 0) {
      console.warn("⚠ Foreign key constraints are disabled");
      return false;
    }

    console.log("✓ Schema integrity verified");
    return true;
  } catch (error) {
    console.error("Schema verification failed:", error);
    return false;
  }
}
