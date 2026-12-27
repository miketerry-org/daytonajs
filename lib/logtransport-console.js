// logtransport-console.js:

"use strict";

const { cfgBoolean } = require("./config");
const { logger } = require("./logger");

class ConsoleLogTransport {
  /**
   * Write a log entry to the console.
   *
   * @param {object} data
   */
  output(data = {}) {
    const method = data.method || "info";

    const output = {
      label: data.label || "",
      message: data.message ?? "",
    };

    const consoleMethod =
      typeof console[method] === "function" ? method : "info";

    console[consoleMethod](consoleMethod, output.label, output.message);
  }
}

// return this instance to the "reequire"
const transport = new ConsoleLogTransport();

module.exports = transport;
