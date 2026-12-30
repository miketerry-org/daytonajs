// utils.js:

"use strict";

const fs = require("fs");
const path = require("path");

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

function findFiles(rootPath = ".", fileMask = "*.*", recursive = true) {
  const results = [];

  const regex = new RegExp(
    "^" +
      fileMask
        .replace(/[.+^${}()|[\]\\]/g, "\\$&")
        .replace(/\*/g, ".*")
        .replace(/\?/g, ".") +
      "$",
    "i"
  );

  function scan(directory) {
    const entries = fs.readdirSync(directory, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (recursive) {
          scan(fullPath);
        }
      } else if (entry.isFile() && regex.test(entry.name)) {
        results.push(path.relative(rootPath, fullPath));
      }
    }
  }

  if (!fs.existsSync(rootPath)) {
    return results;
  }

  scan(rootPath);

  return results.sort((a, b) =>
    path.basename(a).localeCompare(path.basename(b))
  );
}

module.exports = {
  Abstract,
  findFiles,
};
