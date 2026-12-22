// runWebApp.js:

"use strict";

const { logger } = require("./logger");
const { createDBConnection } = require("./createDBConnection");
const { createWebApp } = require("./createWebApp");
const { envNumber } = require("./utils");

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
 * The database connection is created here and passed to the web
 * application. The returned close() method shuts down the HTTP
 * server before closing the database connection.
 *
 * @param {Array<function>} middlewares
 * @param {Array<object>} controllers
 * @returns {Promise<object|undefined>}
 */
async function runWebApp(middlewares = [], controllers = []) {
  let dbConnection;
  let server;

  try {
    // Validate application components.
    if (!Array.isArray(middlewares)) {
      throw new TypeError("Middlewares must be supplied as an array.");
    }

    if (!Array.isArray(controllers)) {
      throw new TypeError("Controllers must be supplied as an array.");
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

    // Create the web application.
    const app = await createWebApp(dbConnection, middlewares, controllers);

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
