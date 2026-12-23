"use strict";

const {
  logger,
  createDBConnection,
  createExpressApp,
  envNumber,
} = require("./index");

function homeRoute(req, res) {
  logger.info("home route", "here");
  res.send("home page");
}

function createRoutes(app) {
  logger.info("createRoutes", 1);
  app.get("/", homeRoute);
  globalThis.app = app;
}

async function main() {
  try {
    const db = await createDBConnection();
    const app = await createExpressApp(db, () => {});

    app.get("/", (req, res, next) => {});
    const port = envNumber("PORT");

    logger.info("starting server on port", port);

    app.listen(port, () => {
      logger.info("server listening on port", port);
    });
  } catch (err) {
    logger.error("ERROR", err);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Test failed:", error);
  process.exitCode = 1;
});
