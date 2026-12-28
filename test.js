
"use strict";

const { main } = require("./lib/main");

/*
 * Seed database.
 */

async function seedData(db) {
  console.log("Seeding database");

  // Perform database initialization here.
}

/*
 * Application options.
 */

const options = {
  seedData,
  seedOnly: true
};

/*
 * Start application in seed-only mode.
 */

async function start() {
  try {
    await main(options);
  } catch (error) {
    console.error(
      "Application startup failed:",
      error
    );

    process.exitCode = 1;
  }
}

/*
 * Run application.
 */

start();
