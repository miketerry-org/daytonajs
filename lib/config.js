// config.js

"use strict";

const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const { logger } = require("./logger");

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

// Load configuration files in order.
// Later files override earlier files.

for (const filename of filenames) {
  if (!fs.existsSync(filename)) {
    continue;
  }

  const contents = fs.readFileSync(filename, "utf8");
  const parsed = dotenv.parse(contents);
  Object.assign(config, parsed);
}

// Existing operating-system environment variables
// take precedence over configuration files.
Object.assign(config, process.env);

for (const filename of filenames) {
  if (!fs.existsSync(filename)) {
    continue;
  }
}

module.exports = {
  config,
  configRoot,
  nodeEnv,
};
