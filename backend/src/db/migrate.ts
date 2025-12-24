import { initializeDatabase, closeDatabase } from "@/db/connection.js";
import { createSchema, seedCandidates, verifySchema } from "@/db/schema.js";

/**
 * Migration runner
 * Initializes database, creates schema, seeds data
 */
async function migrate(): Promise<void> {
  try {
    console.log("🔄 Starting database migration...");

    // Initialize connection
    await initializeDatabase();
    console.log("✓ Database connection established");

    // Create schema
    await createSchema();

    // Seed candidates
    await seedCandidates();

    // Verify integrity
    const isValid = await verifySchema();
    if (!isValid) {
      throw new Error("Schema integrity check failed");
    }

    console.log("✅ Migration completed successfully");
  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await closeDatabase();
  }
}

// Run migration
migrate();
