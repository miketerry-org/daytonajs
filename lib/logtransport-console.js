// logtransport-console.js:

"use strict";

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

module.exports = { ConsoleLogTransport };
