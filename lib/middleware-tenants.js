// middleware-tenants.js:

"use strict";

const fs = require("node:fs");
const { logger } = require("./logger");
const { TenantModel } = require("./model-tenant");

async function tenantsMiddleware(req, res, next) {
  logger.debug("inside tenantMiddleware");
  next();
}

module.exports = { tenantsMiddleware };
