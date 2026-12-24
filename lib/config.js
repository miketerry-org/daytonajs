// config.js:

"use strict";

const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const { logger } = require("./logger");

const rootPath = process.cwd();
const configRoot = path.join(rootPath, "config");

/**
 * Returns a filename relative to the project root.
 *
 * @param {string} filename
 * @returns {string}
 */
function relativeFilename(filename) {
  return path.relative(rootPath, filename);
}

logger.info("configRoot:", relativeFilename(configRoot));

// Load local configuration values from .env.
const localFilename = path.join(rootPath, ".env");
logger.info("Load config file", relativeFilename(localFilename));

dotenv.config({
  path: localFilename,
  quiet: true,
});

// Load environment-specific configuration.
if (process.env.NODE_ENV) {
  const filename = path.join(configRoot, `${process.env.NODE_ENV}.env`);
  logger.info("Load config file", relativeFilename(filename));
  if (fs.existsSync(filename)) {
    dotenv.config({
      path: filename,
      quiet: true,
    });
  }
}

// Load common configuration values.
const commonFilename = path.join(configRoot, "common.env");
logger.info("Load config file", relativeFilename(commonFilename));
dotenv.config({
  path: commonFilename,
  quiet: true,
});

/**
 * Returns an environment variable as a string.
 *
 * @param {string} name
 * @param {string|null} defaultValue
 * @param {boolean} isPublic
 * @returns {string|null}
 */
function cfgString(name, defaultValue = null, isPublic = true) {
  let value = process.env[name];

  if (value === undefined || value.trim() === "") {
    value = defaultValue;
  } else {
    value = value.trim();
  }

  logger.info(name, value, isPublic);

  return value;
}

/**
 * Returns an environment variable as a number.
 *
 * @param {string} name
 * @param {number} defaultValue
 * @param {boolean} isPublic
 * @returns {number}
 */
function cfgNumber(name, defaultValue = 0, isPublic = true) {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    logger.info(name, value, isPublic);
    console.log("name");
    return defaultValue;
  }

  const number = Number(value.trim());

  if (!Number.isFinite(number)) {
    logger.error("Invalid Number", value, isPublic);
    throw new Error(`Environment variable "${name}" must be a valid number.`);
  }

  logger.info(name, number, isPublic);

  return number;
}

/**
 * Returns an environment variable as a boolean.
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
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    logger.info(name, defaultValue, isPublic);
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();

  const trueValues = ["true", "1", "yes", "on"];
  const falseValues = ["false", "0", "no", "off"];

  let result;

  if (trueValues.includes(normalized)) {
    result = true;
  } else if (falseValues.includes(normalized)) {
    result = false;
  } else {
    logger.error(`${name} is ot a boolean`, value, ispublic);
    throw new Error(`Environment variable "${name}" must be a valid boolean.`);
  }

  logger.info(name, result, isPublic);

  return result;
}

module.exports = { cfgString, cfgNumber, cfgBoolean };
