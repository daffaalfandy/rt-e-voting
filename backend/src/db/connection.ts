import sqlite3 from "sqlite3";
import { open, Database } from "sqlite";
import { DB_PATH, DB_DIR } from "@/constants.js";
import fs from "fs";
import path from "path";

let db: Database | null = null;

/**
 * Initialize database connection with WAL mode
 * WAL mode ensures durability and reduces lock contention
 */
export async function initializeDatabase(): Promise<Database> {
  if (db) {
    return db;
  }

  // Ensure data directory exists
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  // Enable WAL mode for durability and concurrency
  await db.exec("PRAGMA journal_mode = WAL");

  // Enable foreign key constraints
  await db.exec("PRAGMA foreign_keys = ON");

  // Configure synchronous mode for balance between safety and performance
  // FULL = safer, slower; NORMAL = good balance
  await db.exec("PRAGMA synchronous = NORMAL");

  return db;
}

/**
 * Get the active database connection
 */
export async function getDatabase(): Promise<Database> {
  if (!db) {
    return initializeDatabase();
  }
  return db;
}

/**
 * Close database connection gracefully
 */
export async function closeDatabase(): Promise<void> {
  if (db) {
    try {
      await db.close();
      db = null;
      console.log("Database connection closed");
    } catch (error) {
      console.error("Error closing database:", error);
    }
  }
}

/**
 * Test database connectivity
 */
export async function testDatabase(): Promise<boolean> {
  try {
    const database = await getDatabase();
    await database.run("SELECT 1");
    return true;
  } catch (error) {
    console.error("Database test failed:", error);
    return false;
  }
}
