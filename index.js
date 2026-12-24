// index.js:

"use strict";

const { config, cfgString, cfgNumber, cfgBoolean } = require("./lib/config");
const { logger, Logger } = require("./lib/logger");
const { createDBConnection } = require("./lib/createDBConnection");
const { createApp } = require("./lib/createApp");
const runApp = require("./lib/runApp");
const { main } = require("./lib/main");

module.exports = {
  logger,
  config,
  main,
  runApp,
  createDBConnection,
  createApp,
  cfgBoolean,
  cfgNumber,
  cfgString,
};
