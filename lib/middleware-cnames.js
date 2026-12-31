// middleware-cnames.js:

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const dotenv = require("dotenv");
const { configRoot } = require("./config");

const filename = path.join(configRoot, "local-cnames.env");
const contents = fs.readFileSync(filename, "utf8");
const cnames = dotenv.parse(contents);

/**
 * Translate a local hostname using the CNAME mappings.
 *
 * @param {object} req
 * @param {object} res
 * @param {function} next
 */
function translateLocalCNames(req, res, next) {
  const hostname = req.hostname.toLowerCase();
  console.log("hostname", hostname);
  console.info("req.host", req.host);
  console.log("cnames",cnames)

console.info("here1")
  if (Object.hasOwn(cnames, hostname)) {
    req.hostOriginal = hostname;
    req.host = cnames[hostname];
    console.info("req.host", req.host);
  }

  next();
}

module.exports = {
  translateLocalCNames,
  cnames,
};
