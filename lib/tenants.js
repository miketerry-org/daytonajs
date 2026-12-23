// tenants.js:

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");

let _db = null;
let localTenants = {};

/*
 * Load local CNAME mappings.
 *
 * The .cnames file uses dotenv-compatible KEY=VALUE entries.
 *
 * For example:
 *
 * www.tworoadsmovement.dev=123456.lifecoaching.com
 * coach1.example.com=654321.lifecoaching.com
 *
 * The KEY is the hostname entered by the user.
 * The VALUE is the canonical tenant hostname.
 *
 * The file is optional. If it does not exist, localTenants
 * remains an empty object.
 */
function loadLocalTenants() {
  const cnamesPath = path.resolve(process.cwd(), "config", ".cnames");

  if (!fs.existsSync(cnamesPath)) {
    localTenants = {};
    return;
  }

  const contents = fs.readFileSync(cnamesPath, "utf8");

  localTenants = dotenv.parse(contents);
}

/*
 * Tenant middleware.
 *
 * Assigns the database connection to the request, resolves
 * local CNAME mappings, and identifies the tenant hostname.
 */
async function tenantMiddleware(req, res, next) {
  console.log("tenant middleware 1");
  try {
    // Assign the database connection to the request.
    req.db = _db;

    // Preserve the original hostname supplied by Express.
    const originalHost = req.headers.host;
    const originalHostname = req.hostname;

    req.originalHost = originalHost;
    req.originalHostname = originalHostname;

    // First see if there is a local CNAME.
    const hostname = originalHostname.toLowerCase();

    // Resolve the hostname to its canonical tenant hostname.
    const tenantHostname = (localTenants[hostname] || hostname).toLowerCase();

    // Modify the request host so subsequent code sees
    // the canonical tenant hostname.
    if (tenantHostname !== hostname) {
      req.headers.host = tenantHostname;

      // Also update the forwarded host when present.
      if (req.headers["x-forwarded-host"]) {
        req.headers["x-forwarded-host"] = tenantHostname;
      }
    }

    // Make the resolved hostname available to subsequent middleware.
    req.tenantHostname = tenantHostname;

    // Find the tenant using an exact hostname match.
    const tenant = await _db
      .collection("tenants")
      .findOne({ hostname: tenantHostname });

    // If the tenant does not exist, return a 404 error.
    if (!tenant) {
      const err = new Error("Page not found");
      err.status = 404;

      return next(err);
    }

    // Assign the tenant document to the request.
    req.tenant = tenant;

    // Call next middleware in chain.
    next();
  } catch (err) {
    next(err);
  }
}

/*
 * Initialize the tenants module.
 *
 * The database connection is passed in by the application
 * and assigned to each request parameter.
 *
 * Returns the tenant middleware to be given to the express app.
 */
function tenants(dbConnection) {
  console.info("tenants 1");
  // Initialize module db connection which will be assigned to each "req" parameter.
  _db = dbConnection;

  // Load local CNAME mappings.
  loadLocalTenants();
  console.info("tenants 2");

  // Return the tenant middleware to be given to the express app.
  return tenantMiddleware;
}

module.exports = { tenants };
