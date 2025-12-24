import { initializeDatabase, closeDatabase } from "@/db/connection.js";
import { createSchema, seedCandidates } from "@/db/schema.js";

/**
 * Initialize database on startup
 * Runs schema creation and seeding
 */
async function initDb(): Promise<void> {
  try {
    console.log("🔄 Initializing database...");

    await initializeDatabase();
    console.log("✓ Database connection established");

    await createSchema();
    console.log("✓ Schema created");

    await seedCandidates();
    console.log("✓ Candidates seeded");

    console.log("✅ Database initialization complete");
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    process.exit(1);
  } finally {
    await closeDatabase();
  }
}

// Run initialization
initDb();
