import express, { Express, Request, Response } from "express";
import { initializeDatabase, closeDatabase } from "@/db/connection.js";
import { createSchema, seedCandidates } from "@/db/schema.js";
import { API_PORT } from "@/constants.js";
import { successResponse } from "@/utils/response.js";

const app: Express = express();

// Middleware
app.use(express.json());

// Request logging middleware
app.use((req: Request, res: Response, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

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
