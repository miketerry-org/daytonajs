"use strict";

const { logger } = require("./lib/logger");
const { cfgString, cfgNumber, cfgBoolean } = require("./lib/config");
const { createDBConnection } = require("./lib/createDBConnection");
const { createExpressApp } = require("./lib/createExpressApp");

function homeRoute(req, res) {
  logger.info("inside", "homeRoute");
  res.status(201).send("This is the Home Page.");
}

async function defineRoutes(app) {
  app.get("/", homeRoute);
  logger.info("defineRoutes", "done");
}

async function main() {
  let db;
  let server;

  try {
    db = await createDBConnection();

    const app = await createExpressApp(db, defineRoutes);

    logger.info("working", true);

    const port = cfgNumber("PORT");

    server = app.listen(port, () => {
      logger.info("server listening on port", port);
    });
  } catch (error) {
    logger.error("Rebuild failed", error);
    process.exitCode = 1;

    if (db) {
      await db.close();
      logger.info("database connection", "closed");
    }
  }
}

main();

module.exports = {
  cfgString,
  cfgNumber,
  cfgBoolean,
};
