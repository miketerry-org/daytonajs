// logtransport-console.js:

"use strict";

class ConsoleLogTransport {
  /**
   * Write a log entry to the console.
   *
   * @param {object} data
   */
  output(data = {}) {
    const method = data.method || "log";
    const label = data.label || "";
    const message = data.message ?? "";

    // Console does not have a setup method.
    if (method === "setup") {
      console.log("setup", label, message);
      return;
    }

    // Use the requested console method when available.
    const consoleMethod =
      typeof console[method] === "function" ? method : "log";

    console[consoleMethod](method, label, message);
  }
}

module.exports = {
  ConsoleLogTransport,
};
