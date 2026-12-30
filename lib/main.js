// main.js:

"use strict";

const { config } = require("./config");
const { cfgNumber, cfgBoolean } = require("./cfgValues");
const { logger } = require("./logger");
const dbConnection = require("./db-connection");
const { createApp } = require("./createApp");

// console.log("config", config);

/*
 * Enable buffering before initializing transports.
 */
logger.buffering = true;

// if configuration requests console logging
if (cfgBoolean("LOG_TO_CONSOLE")) {
  const { ConsoleLogTransport } = require("./logtransport-console");
  logger.addTransport(new ConsoleLogTransport());
}

/**
 * Start the application.
 *
 * @param {object} [options={}]
 * @param {function} [options.defineRoutes]
 * @param {function} [options.seedData]
 * @param {boolean} [options.seedOnly=false]
 * @returns {Promise<object|undefined>}
 */
async function main(options = {}) {
  let db = null;
  let app = null;
  let server = null;
  let closing = null;

  /*
   * Validate options.
   */
  if (
    options === null ||
    typeof options !== "object" ||
    Array.isArray(options)
  ) {
    throw new TypeError("main options must be an object.");
  }

  const { defineRoutes, seedData, seedOnly = false } = options;

  if (defineRoutes != null && typeof defineRoutes !== "function") {
    throw new TypeError("defineRoutes must be a function.");
  }

  if (seedData != null && typeof seedData !== "function") {
    throw new TypeError("seedData must be a function.");
  }

  if (typeof seedOnly !== "boolean") {
    throw new TypeError("seedOnly must be a boolean.");
  }

  if (!seedOnly && !defineRoutes) {
    throw new Error("defineRoutes is required when seedOnly is false.");
  }

  if (seedOnly && !seedData) {
    throw new Error("seedData is required when seedOnly is true.");
  }

  /*
   * Close application resources.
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

          logger.info("shutdown", "HTTP server stopped");
        }
      } catch (error) {
        logger.error("shutdown", "HTTP server shutdown failed", error.message);
      } finally {
        try {
          if (dbConnection.connected) {
            await dbConnection.disconnect();

            logger.info("shutdown", "MongoDB disconnected");
          }
        } catch (error) {
          logger.error("shutdown", "Database shutdown failed", error.message);
        }
      }
    })();

    return closing;
  }

  try {
    /*
     * Validate HTTP port.
     */
    const port = cfgNumber("PORT", 3000);

    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be between 1 and 65535.");
    }

    logger.info("startup", "Starting application");

    /*
     * Establish MongoDB connection.
     */
    await dbConnection.onConnected(async (connection) => {
      db = connection.connection;

      logger.info("startup", "MongoDB connection established");

      /*
       * Initialize MongoDB logging transport.
       */
      if (cfgBoolean("LOG_TO_DATABASE")) {
        const mongoTransport = require("./logtransport-mongodb");

        await mongoTransport.initialize();

        logger.addTransport(mongoTransport);

        logger.info("startup", "MongoDB logging transport initialized");
      }

      /*
       * Database is ready.
       *
       * Disable buffering and flush pending log entries
       * to all registered transports.
       */
      logger.buffering = false;

      /*
       * Execute optional database initialization.
       */
      if (seedData) {
        logger.info("startup", "Executing database initialization");

        await seedData(db);

        logger.info("startup", "Database initialization completed");
      }

      /*
       * Seed-only mode.
       */
      if (seedOnly) {
        logger.info("startup", "Seed-only mode enabled. Skipping HTTP server.");

        return;
      }

      /*
       * Create Express application.
       */
      logger.info("startup", "Creating Express application");

      app = await createApp(db, defineRoutes);

      /*
       * Start HTTP server.
       */
      logger.info("startup", "Starting HTTP server", port);

      server = await new Promise((resolve, reject) => {
        const httpServer = app.listen(port);

        httpServer.once("error", reject);

        httpServer.once("listening", () => {
          httpServer.removeListener("error", reject);

          resolve(httpServer);
        });
      });

      logger.info("startup", "HTTP server listening", port);
      logger.info("startup", "Application started successfully");
    });

    /*
     * Seed-only execution.
     */
    if (seedOnly) {
      await close();

      return {
        app: null,
        server: null,
        db: null,
        dbConnection,
        close,
        seedOnly: true,
      };
    }

    /*
     * Handle application shutdown.
     */
    const shutdown = async (signal) => {
      logger.info("shutdown", "Received shutdown signal", signal);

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
      db,
      dbConnection,
      close,
      seedOnly: false,
    };
  } catch (error) {
    console.error("Application startup failed:", error);

    logger.error("startup", "Application startup failed", error.message);

    await close();

    process.exitCode = 1;

    return undefined;
  }
}

module.exports = { main };
