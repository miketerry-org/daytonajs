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
      timestamp: data.timestamp || new Date().toISOString(),
      tenant_id: data.tenant_id || "",
      user_id: data.user_id || "",
      session_id: data.session_id || "",
      label: data.label || "",
      message: data.message ?? "",
    };

    const consoleMethod =
      typeof console[method] === "function" ? method : "info";

    console[consoleMethod](output);
  }
}

// Self-register the transport.
if (cfgBoolean("LOG_CONSOLE", false)) {
  logger.addTransport(new ConsoleLogTransport());
}

module.exports = { ConsoleLogTransport };
