// envValues.js:

"use strict";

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
    return defaultValue;
  }

  const number = Number(value.trim());

  if (!Number.isFinite(number)) {
    throw new Error(`Environment variable "${name}" must be a valid number.`);
  }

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
    throw new Error(`Environment variable "${name}" must be a valid boolean.`);
  }

  console.log(name, result);
  return result;
}

module.exports = { envString, envNumber, envBoolean };
