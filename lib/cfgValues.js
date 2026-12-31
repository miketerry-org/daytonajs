// cfgValues.js:

"use strict";

const { config } = require("./config");
const { logger } = require("./logger");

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

  logger.setup(name, result);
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
    logger.setup(name, defaultValue);
    return defaultValue;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(`Configuration "${name}" must be a valid number.`);
  }

  logger.setup(name, number);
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
    logger.setup(name, defaultValue);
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
    throw new Error(`Configuration "${name}" must be a valid boolean.`);

    logger.setup(name, result);
  }

  return result;
}

module.exports = { cfgString, cfgNumber, cfgBoolean };
