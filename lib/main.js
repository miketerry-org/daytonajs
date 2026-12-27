// main.js:

"use strict";

const { cfgNumber } = require("./config");
const { logger } = require("./logger");
const { createDBConnection } = require("./createDBConnection");
const { createApp } = require("./createApp");

/**
 * Starts the application.
 *
 * @param {function} defineRoutes
 * @returns {Promise<object|undefined>}
 */
async function main(defineRoutes) {
  let db;
  let server;
  let closing;

  // Validate application definition.
  if (typeof defineRoutes !== "function") {
    throw new TypeError("defineRoutes must be a function.");
  }

  /**
   * Closes the HTTP server and database connection.
   *
   * Safe to call multiple times.
   *
   * @returns {Promise<void>}
   */
  async function close() {
    if (closing) {
      return closing;
    }

    closing = (async () => {
      try {
        if (server && server.listening) {
          await new Promise((resolve, reject) => {
            server.close((error) => {
              if (error) {
                reject(error);
              } else {
                resolve();
              }
            });
          });

          logger.info("HTTP server stopped");
        }
      } catch (error) {
        logger.error("HTTP server shutdown failed:", error);
      } finally {
        if (db && db.readyState !== 0) {
          try {
            await db.close();
            logger.info("Database connection closed");
          } catch (error) {
            logger.error("Database shutdown failed:", error);
          }
        }
      }
    })();

    return closing;
  }

  try {
    // Get and validate server port.
    const port = cfgNumber("PORT", 3000);

    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be between 1 and 65535.");
    }

    // Establish database connection.
    console.info("Connecting to MongoDB...");

    db = await createDBConnection();

    if (!db || db.readyState !== 1) {
      throw new Error("Failed to establish the MongoDB connection.");
    }

    console.info("Database connected");

    // Initialize logging transports.
    // require("./logtransport-console");
    logger.info("Console log transport registered");

    // require("./logtransport-csv");
    logger.info("CSV log transport registered");

    // require("./logtransport-mongodb");
    logger.info("MongoDB log transport registered");

    console.info("Logging transports initialized");

    // Create Express application.
    console.info("Creating Express application...");

    const app = await createApp(db, defineRoutes);

    console.info("Express created");

    // Start HTTP server.
    console.info("Starting HTTP server on port:", port);

    server = await new Promise((resolve, reject) => {
      const httpServer = app.listen(port);

      httpServer.once("error", reject);

      httpServer.once("listening", () => {
        httpServer.removeListener("error", reject);
        resolve(httpServer);
      });
    });

    logger.info("Server started on port", port);

    console.info("Application started successfully");

    // Register graceful shutdown handlers.
    const shutdown = async (signal) => {
      logger.info("Received shutdown signal", signal);

      process.removeListener("SIGINT", shutdown);
      process.removeListener("SIGTERM", shutdown);

      await close();

      process.exitCode = 0;
    };

    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);

    return {
      app,
      server,
      dbConnection: db,
      close,
    };
  } catch (error) {
    console.error("Application startup failed:", error);

    logger.error("Application startup failed:", error);

    await close();

    process.exitCode = 1;

    return undefined;
  }
}

module.exports = { main };
