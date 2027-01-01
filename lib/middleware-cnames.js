// middleware-cnames.js:

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");
const { configRoot } = require("./config");
const { logger } = require("./logger.js");

const filename = path.join(configRoot, "local-cnames.env");

/**
 * Load local CNAME mappings.
 */
function loadCNames() {
  if (!fs.existsSync(filename)) {
    return {};
  }

  const contents = fs.readFileSync(filename, "utf8");
  const parsed = dotenv.parse(contents);

  const mappings = {};

  for (const [hostname, target] of Object.entries(parsed)) {
    const source = hostname.trim().toLowerCase();
    const destination = target.trim().toLowerCase();

    if (!source || !destination) {
      continue;
    }

    mappings[source] = destination;
  }

  return mappings;
}

const cnames = loadCNames();

/**
 * Translate a local hostname using the CNAME mappings.
 *
 * The original hostname is preserved in req.hostOriginal.
 * The translated hostname is assigned to req.tenantHost.
 *
 * @param {object} req
 * @param {object} res
 * @param {function} next
 */
function translateLocalCNames(req, res, next) {
  logger.debug("translateLocalCName", 1);
  try {
    const hostname = req.hostname.toLowerCase();

    req.hostOriginal = hostname;
    req.tenantHost = hostname;

    if (Object.hasOwn(cnames, hostname)) {
      req.tenantHost = cnames[hostname];
    }

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  translateLocalCNames,
  cnames,
};
