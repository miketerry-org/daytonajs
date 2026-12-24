// main:

"use strict";

const { cfgString, cfgNumber, cfgBoolean } = require("./config");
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

  try {
    // Validate application definition.
    if (typeof defineRoutes !== "function") {
      throw new TypeError("defineRoutes must be a function.");
    }

    // Get and validate server port.
    const port = cfgNumber("PORT", 3000);

    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be between 1 and 65535.");
    }

    // Establish database connection.
    db = await createDBConnection();

    if (!db || db.readyState !== 1) {
      throw new Error("Failed to establish the MongoDB connection.");
    }

    logger.info("Database connected");

    // Create Express application.
    const app = await createApp(db, defineRoutes);

    // Start HTTP server.
    server = await new Promise((resolve, reject) => {
      const httpServer = app.listen(port);

      httpServer.once("listening", () => resolve(httpServer));
      httpServer.once("error", reject);
    });

    logger.info("Server listening on port", port);

    // Graceful shutdown.
    let closing;

    async function close() {
      if (closing) {
        return closing;
      }

      closing = (async () => {
        try {
          if (server.listening) {
            await new Promise((resolve, reject) => {
              server.close((error) => {
                if (error) {
                  reject(error);
                } else {
                  resolve();
                }
              });
            });
          }

          logger.info("HTTP server stopped");
        } finally {
          if (db.readyState !== 0) {
            await db.close();
          }

          logger.info("Database connection closed");
        }
      })();

      return closing;
    }

    return {
      app,
      server,
      dbConnection: db,
      close,
    };
  } catch (error) {
    logger.error("Application startup failed:", error);

    if (server && server.listening) {
      try {
        await new Promise((resolve, reject) => {
          server.close((closeError) => {
            if (closeError) {
              reject(closeError);
            } else {
              resolve();
            }
          });
        });
      } catch (closeError) {
        logger.error("HTTP server shutdown failed:", closeError);
      }
    }

    if (db && db.readyState !== 0) {
      try {
        await db.close();
        logger.info("Database connection closed");
      } catch (closeError) {
        logger.error("Database shutdown failed:", closeError);
      }
    }

    process.exitCode = 1;
    return undefined;
  }
}

module.exports = { main };
