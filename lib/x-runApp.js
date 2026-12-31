// runApp.js:

"use strict";

const { logger } = require("./logger");
const { createDBConnection } = require("./createDBConnection");
const { createApp } = require("./createApp");
const { cfgString, cfgNumber, cfgBoolean } = require("./cfgValues");

/**
 * Closes a Mongoose database connection.
 *
 * @param {object} dbConnection
 * @returns {Promise<void>}
 */
async function closeDBConnection(dbConnection) {
  if (dbConnection && dbConnection.readyState !== 0) {
    await dbConnection.close();
  }
}

/**
 * Starts the web application.
 *
 * @param {function} createRoutes
 * @returns {Promise<object|undefined>}
 */
async function runWebApp(createRoutes) {
  let dbConnection;
  let server;

  try {
    // Validate application definition.
    if (typeof createRoutes !== "function") {
      throw new TypeError("createRoutes must be a function.");
    }

    // Get server port.
    const port = envNumber("PORT", 3000);

    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be between 1 and 65535.");
    }

    // Establish the database connection.
    dbConnection = await createDBConnection();

    if (!dbConnection || dbConnection.readyState !== 1) {
      throw new Error("Failed to establish the MongoDB connection.");
    }

    logger.info("Database connected");

    // Create the application.
    const app = await createApp(dbConnection, createRoutes);

    // Start the HTTP server.
    server = await new Promise((resolve, reject) => {
      const httpServer = app.listen(port);

      httpServer.once("listening", () => {
        resolve(httpServer);
      });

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
          // Stop accepting requests and finish existing connections.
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
          // Close the database connection.
          await closeDBConnection(dbConnection);

          logger.info("Database connection closed");
        }
      })();

      return closing;
    }

    return {
      app,
      server,
      dbConnection,
      close,
    };
  } catch (error) {
    logger.error("Application startup failed:", error);

    // Close the HTTP server if it was started.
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

    // Release the database connection if startup fails.
    if (dbConnection) {
      try {
        await closeDBConnection(dbConnection);

        logger.info("Database connection closed after startup failure");
      } catch (closeError) {
        logger.error("Database shutdown failed:", closeError);
      }
    }

    process.exitCode = 1;

    return undefined;
  }
}

module.exports = { runWebApp };
