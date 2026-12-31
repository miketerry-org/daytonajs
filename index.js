// index.js:

"use strict";

const { config } = require("./lib/config");
const {cfgString, cfgNumber, cfgBoolean} = require("./lib/cfgValues")
const { logger, Logger } = require("./lib/logger");
const { DBConnection } = require("./lib/db-connection");
const { createApp } = require("./lib/createApp");
const { main } = require("./lib/main");
const { render } = require("./lib/render.js");
const { TenantModel } = require("./lib/model-tenant");
const express = require("express");

module.exports = {
  logger,
  config,
  main,
  DBConnection,
  createApp,
  cfgBoolean,
  cfgNumber,
  cfgString,
  Router: express.Router,
  render,
  TenantModel,
};
