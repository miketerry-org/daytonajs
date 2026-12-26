tenants.js:// 


"use strict";

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

/**
 * Normalize a hostname.
 *
 * @param {string} hostname
 * @returns {string}
 */
function normalizeHostname(hostname) {
  if (typeof hostname !== "string") {
    return "";
  }

  return hostname
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
}

/**
 * Load local CNAME mappings.
 *
 * The .cnames file uses dotenv-compatible KEY=VALUE entries.
 *
 * Example:
 *
 * www.tworoadsmovement.dev=123456.lifecoaching.com
 * coach1.example.com=654321.lifecoaching.com
 *
 * KEY   = Original hostname
 * VALUE = Canonical tenant hostname
 *
 * @returns {object}
 */
function loadLocalTenants() {
  const cnamesPath = path.resolve(
    process.cwd(),
    "config",
    ".cnames"
  );

  let contents;

  try {
    contents = fs.readFileSync(cnamesPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return {};
    }

    throw error;
  }

  const mappings = dotenv.parse(contents);
  const tenants = {};

  for (const [hostname, tenantHostname] of Object.entries(mappings)) {
    const key = normalizeHostname(hostname);
    const value = normalizeHostname(tenantHostname);

    if (!key || !value) {
      throw new Error(
        `Invalid CNAME mapping: ${hostname}`
      );
    }

    tenants[key] = value;
  }

  return tenants;
}

/**
 * Create tenant middleware.
 *
 * @param {object} dbConnection
 * @returns {function}
 */
function tenants(dbConnection) {
  if (
    !dbConnection ||
    typeof dbConnection.collection !== "function"
  ) {
    throw new TypeError(
      "tenants() requires a valid MongoDB database connection."
    );
  }

  // Keep application-specific values in this closure.
  const db = dbConnection;

  // Load local CNAME mappings.
  const localTenants = loadLocalTenants();

  // Obtain the tenants collection.
  const collection = db.collection("tenants");

  /**
   * Tenant middleware.
   *
   * @param {object} req
   * @param {object} res
   * @param {function} next
   */
  async function tenantMiddleware(req, res, next) {
    try {
      // Assign the database connection to the request.
      req.db = db;

      // Preserve the original host information.
      req.originalHost = req.headers.host || "";
      req.originalHostname = req.hostname || "";

      // Normalize the original hostname.
      const hostname = normalizeHostname(req.hostname);

      if (!hostname) {
        const error = new Error("Invalid hostname");
        error.status = 400;

        return next(error);
      }

      // Resolve local CNAME mappings.
      const tenantHostname = normalizeHostname(
        localTenants[hostname] || hostname
      );

      // Make the canonical hostname available to subsequent middleware.
      req.tenantHostname = tenantHostname;

      // Find the tenant using an exact hostname match.
      const tenant = await collection.findOne({
        hostname: tenantHostname,
      });

      // Return 404 if the tenant does not exist.
      if (!tenant) {
        const error = new Error("Page not found");
        error.status = 404;

        return next(error);
      }

      // Assign the tenant document to the request.
      req.tenant = tenant;

      // Continue middleware execution.
      return next();

    } catch (error) {
      return next(error);
    }
  }

  return tenantMiddleware;
}

module.exports = { tenants };
