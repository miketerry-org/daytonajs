// utils.js:

"use strict";

const { logger } = require("./logger");

/**
 * Abstract base class.
 */
class Abstract {
  _classname;

  constructor() {
    this._classname = this.constructor.name;
  }

  get classname() {
    return this._classname;
  }

  notImplemented(method = "") {
    const msg = `"${this.classname}.${method}", Method must be implemented!`;
    throw new Error(msg);
  }
}

/**
 * Returns an environment variable as a string.
 *
 * @param {string} name
 * @param {string|null} defaultValue
 * @param {boolean} isPublic
 * @returns {string|null}
 */
function envString(name, defaultValue = null, isPublic = true) {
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
function envNumber(name, defaultValue = 0, isPublic = true) {
  const value = process.env[name];

  if (value === undefined || value.trim() === "") {
    logger.info(name, defaultValue, isPublic);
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
function envBoolean(name, defaultValue = false, isPublic = true) {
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

module.exports = {
  Abstract,
  envString,
  envNumber,
  envBoolean,
};
