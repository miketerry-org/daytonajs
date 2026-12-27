// main.js:

"use strict";

const { cfgNumber, cfgBoolean } = require("./config");
const { logger } = require("./logger");
const dbConnection = require("./db-connection");
const { createApp } = require("./createApp");

async function main(initializeDatabase = undefined) {
  let db = null;
  let server = null;
  let closing = null;

  if (
    initializeDatabase !== undefined &&
    typeof initializeDatabase !== "function"
  ) {
    throw new TypeError("initializeDatabase must be a function.");
  }

  /*
   * Initialize log transports that do not require MongoDB.
   */
  if (cfgBoolean("LOG_TO_CONSOLE")) {
    logger.addTransport(require("./logtransport-console"));
  }
  if (cfgBoolean("LOG_TO_CSV")) {
    logger.addTransport(require("./logtransport-csv"));
  }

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
        logger.error("HTTP server shutdown failed", error.message);
      } finally {
        try {
          if (dbConnection.connected) {
            await dbConnection.disconnect();
          }
        } catch (error) {
          logger.error("Database shutdown failed", error.message);
        }
      }
    })();

    return closing;
  }

  try {
    const port = cfgNumber("PORT", 3000);

    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be between 1 and 65535.");
    }

    /*
     * Establish the MongoDB connection.
     *
     * The optional callback runs after the connection is active.
     */
    await dbConnection.onConnected(async (connection) => {
      db = connection.connection;

      logger.info("MongoDB connection established");

      if (initializeDatabase) {
        await initializeDatabase(connection);
      }
    });

    /*
     * Initialize the MongoDB logging transport.
     *
     * This module must not be required before the database is connected.
     */
    if (cfgBoolean("LOG_TO_DATABASE")) {
      const mongoTransport = require("./logtransport-mongodb");

      await mongoTransport.initialize();

      logger.addTransport(mongoTransport);

      logger.info("MongoDB logging transport initialized");
    }

    /*
     * Create the Express application.
     */
    logger.info("Creating Express application");

    const app = await createApp(db);

    /*
     * Start the HTTP server.
     */
    logger.info("Starting HTTP server", port);

    server = await new Promise((resolve, reject) => {
      const httpServer = app.listen(port, () => {
        console.info("port", port);
      });

      httpServer.once("error", reject);

      httpServer.once("listening", () => {
        httpServer.removeListener("error", reject);
        resolve(httpServer);
      });
    });

    logger.info("Server started", port);
    logger.info("Application started successfully");

    /*
     * Handle application shutdown.
     */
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
      dbConnection,
      close,
    };
  } catch (error) {
    console.error("Application startup failed:", error);

    logger.error("Application startup failed", error.message);

    await close();

    process.exitCode = 1;

    return undefined;
  }
}

module.exports = { main };
