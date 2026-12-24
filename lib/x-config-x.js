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

module.exports = {
  config: process.env,
};
