// logger.js:

"use strict";

const { cfgBoolean } = require("./config");
const { ConsoleLogTransport } = require("./consoleLogTransport");

class Logger {
  _data = {
    tenant_id: "",
    user_id: "",
    session_id: "",
  };

  _transports = [];

  constructor() {
    if (cfgBoolean("LOG_CONSOLE", false)) {
      this.addTransport(new ConsoleLogTransport());
    }
  }

  /**
   * Add a log transport.
   *
   * @param {object} transport
   */
  addTransport(transport) {
    if (!transport || typeof transport.output !== "function") {
      throw new TypeError("Log transport must implement output().");
    }

    this._transports.push(transport);

    return this;
  }

  /**
   * Remove all log transports.
   */
  clearTransports() {
    this._transports = [];

    return this;
  }

  /**
   * Assign logging context.
   *
   * @param {object} context
   */
  setContext(context = {}) {
    if (Object.hasOwn(context, "tenant_id")) {
      this.tenant_id = context.tenant_id;
    }

    if (Object.hasOwn(context, "user_id")) {
      this.user_id = context.user_id;
    }

    if (Object.hasOwn(context, "session_id")) {
      this.session_id = context.session_id;
    }

    return this;
  }

  /**
   * Clear logging context.
   */
  clearContext() {
    this._data.tenant_id = "";
    this._data.user_id = "";
    this._data.session_id = "";

    return this;
  }

  /**
   * Send a log entry to all registered transports.
   *
   * @param {string} method
   * @param {string} label
   * @param {*} message
   */
  _output(method, label, message) {
    // Nothing to do if no transports are registered.
    if (this._transports.length === 0) {
      return;
    }

    const data = {
      timestamp: new Date().toISOString(),
      tenant_id: this._data.tenant_id,
      user_id: this._data.user_id,
      session_id: this._data.session_id,
      method,
      label,
      message,
    };

    for (const transport of this._transports) {
      try {
        transport.output({ ...data });
      } catch (error) {
        // A failing transport must not stop other transports.
        console.error("Log transport error:", error);
      }
    }
  }

  debug(label = "", message = "") {
    this._output("debug", label, message);
  }

  info(label = "", message = "") {
    this._output("info", label, message);
  }

  warn(label = "", message = "") {
    this._output("warn", label, message);
  }

  error(label = "", message = "") {
    this._output("error", label, message);
  }

  get tenant_id() {
    return this._data.tenant_id;
  }

  set tenant_id(value) {
    this._data.tenant_id = value ?? "";
  }

  get user_id() {
    return this._data.user_id;
  }

  set user_id(value) {
    this._data.user_id = value ?? "";
  }

  get session_id() {
    return this._data.session_id;
  }

  set session_id(value) {
    this._data.session_id = value ?? "";
  }
}

// Create the global logger.
const logger = new Logger();

// Export.
module.exports = {
  logger,
  Logger,
};
