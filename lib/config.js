// config.js

"use strict";

const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const { logger } = require("./lib/logger");

// --------------------------------------------------
// Environment
// --------------------------------------------------

const nodeEnv = process.env.NODE_ENV || "dev";
process.env.NODE_ENV = nodeEnv;

// --------------------------------------------------
// Paths
// --------------------------------------------------

const rootPath = process.cwd();
const configRoot = path.join(rootPath, "config");

const filenames = [
  path.join(configRoot, "common.env"),
  path.join(configRoot, `${nodeEnv}.env`),
  path.join(rootPath, ".env"),
];

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const config = {};

logger.info("nodeEnv:", nodeEnv);
logger.info("rootPath:", rootPath);
logger.info("configRoot:", configRoot);

// Load configuration files in order.
// Later files override earlier files.

for (const filename of filenames) {
  if (!fs.existsSync(filename)) {
    logger.info("Config file not found:", filename);
    continue;
  }

  logger.info("Load config file:", filename);

  const contents = fs.readFileSync(filename, "utf8");
  const parsed = dotenv.parse(contents);

  Object.assign(config, parsed);
}

// Existing operating-system environment variables
// take precedence over configuration files.
Object.assign(config, process.env);

// --------------------------------------------------
// Internal helper
// --------------------------------------------------

function getValue(name) {
  if (typeof name !== "string" || name.trim() === "") {
    throw new TypeError("Configuration name must be a non-empty string.");
  }

  const value = config[name];

  if (value === undefined || value === null) {
    return undefined;
  }

  return typeof value === "string" ? value.trim() : value;
}

// --------------------------------------------------
// cfgString
// --------------------------------------------------

/**
 * Returns a configuration value as a string.
 *
 * @param {string} name
 * @param {string|null} defaultValue
 * @param {boolean} isPublic
 * @returns {string|null}
 */
function cfgString(name, defaultValue = null, isPublic = true) {
  const value = getValue(name);

  const result =
    value === undefined || value === "" ? defaultValue : String(value);

  logger.info(name, result, isPublic);

  return result;
}

// --------------------------------------------------
// cfgNumber
// --------------------------------------------------

/**
 * Returns a configuration value as a number.
 *
 * @param {string} name
 * @param {number} defaultValue
 * @param {boolean} isPublic
 * @returns {number}
 */
function cfgNumber(name, defaultValue = 0, isPublic = true) {
  const value = getValue(name);

  if (value === undefined || value === "") {
    logger.info(name, defaultValue, isPublic);

    return defaultValue;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    logger.error("Invalid Number", value, isPublic);

    throw new Error(`Configuration "${name}" must be a valid number.`);
  }

  logger.info(name, number, isPublic);

  return number;
}

// --------------------------------------------------
// cfgBoolean
// --------------------------------------------------

/**
 * Returns a configuration value as a boolean.
 *
 * Accepted true values:
 * true, 1, yes, on
 *
 * Accepted false values:
 * false, 0, no, off
 *
 * @param {string} name
 * @param {boolean} defaultValue
 * @param {boolean} isPublic
 * @returns {boolean}
 */
function cfgBoolean(name, defaultValue = false, isPublic = true) {
  const value = getValue(name);

  if (value === undefined || value === "") {
    logger.info(name, defaultValue, isPublic);

    return defaultValue;
  }

  const normalized = String(value).toLowerCase();

  const trueValues = ["true", "1", "yes", "on"];
  const falseValues = ["false", "0", "no", "off"];

  let result;

  if (trueValues.includes(normalized)) {
    result = true;
  } else if (falseValues.includes(normalized)) {
    result = false;
  } else {
    logger.error("Invalid Boolean", value, isPublic);

    throw new Error(`Configuration "${name}" must be a valid boolean.`);
  }

  logger.info(name, result, isPublic);

  return result;
}

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
  config,
  nodeEnv,
  cfgString,
  cfgNumber,
  cfgBoolean,
};
