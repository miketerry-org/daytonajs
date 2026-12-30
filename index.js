// index.js:

"use strict";

const { config } = require("./lib/config");
const {cfgString, cfgNumber, cfgBoolean} = require("./lib/cfgValues")
const { logger, Logger } = require("./lib/logger");
const { createDBConnection } = require("./lib/createDBConnection");
const { createApp } = require("./lib/createApp");
const runApp = require("./lib/runApp");
const { main } = require("./lib/main");
const { render } = require("./lib/render.js");
const { TenantModel } = require("./lib/model-tenant");
const express = require("express");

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
  Router: express.Router,
  render,
  TenantModel,
};
