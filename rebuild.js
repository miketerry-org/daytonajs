"use strict";

const { logger } = require("./lib/logger");
const { cfgString, cfgNumber, cfgBoolean } = require("./lib/config");

const { createDBConnection } = require("./lib/createDBConnection");

async function main() {
  let db;

  try {
    db = await createDBConnection();

    logger.info("working", true);
  } catch (error) {
    logger.error("Rebuild failed", error);
    process.exitCode = 1;
  } finally {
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
