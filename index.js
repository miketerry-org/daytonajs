// index.js:

"use strict";

const { config } = require("./lib/config");
const { logger, Logger } = require("./lib/logger");
const { runWebApp } = require("./lib/runWebApp");
const { createDBConnection } = require("./lib/createDBConnection");
const { createExpressApp } = require("./lib/createExpressApp");
const { createWebApp } = require("./lib/createWebApp");
const { envBoolean, envNumber, envString } = require("./lib/utils");

module.exports = {
  logger,
  config,
  runWebApp,
  createDBConnection,
  createWebApp,
  createExpressApp,
  envBoolean,
  envNumber,
  envString,
};
