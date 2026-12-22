// view.js

"use strict";

const path = require("node:path");
// const { render } = require("./html");

// ============================================================
// Express view engine
// ============================================================

/**
 * Express-compatible view engine.
 *
 * Express calls this function with:
 *
 * filePath  - Absolute path to the view file.
 * options   - Express locals and rendering options.
 * callback  - Callback receiving (error, html).
 *
 * View files must export a function.
 */

function engine(filePath, options = {}, callback) {

  try {

    if (typeof callback !== "function") {
      throw new TypeError("A rendering callback is required.");
    }

    if (typeof filePath !== "string" || !filePath) {
      throw new TypeError("A valid view file path is required.");
    }

    const resolvedPath = path.resolve(filePath);

    // Load or reload the view module.

    if (options.cache !== true) {

      const cachedPath = require.resolve(resolvedPath);

      delete require.cache[cachedPath];
    }

    const view = require(resolvedPath);

    // Validate the exported view function.

    if (typeof view !== "function") {
      throw new TypeError(
        `View must export a function: ${resolvedPath}`
      );
    }

    // Render the view using mt-html.

    const html = render(options, view);

    if (typeof html !== "string") {
      throw new TypeError(
        `View did not produce HTML: ${resolvedPath}`
      );
    }

    callback(null, html);

  } catch (error) {

    callback(error);
  }
}

// ============================================================
// Module exports
// ============================================================

// Supports:
//
// const engine = require("mt-view");
//
// app.engine("js", engine);
//
// Also supports:
//
// const { engine } = require("mt-view");

module.exports = engine;

module.exports.engine = engine;

// Express-compatible engine convention.

module.exports.__express = engine;
