// logger.js:

"use strict";

const { envBoolean } = require("./envValues");

class Logger {
  _data = {
    tenant_id: "",
    user_id: "",
    session_id: "",
  };

  _transports = [];

  _buffer = [];
  _buffering = true;

  _hide_debug = false;
  _hide_info = false;
  _hide_warn = false;
  _hide_error = false;

  constructor() {
    this._hide_debug = envBoolean("HIDE_DEBUG", false);
    this._hide_info = envBoolean("HIDE_INFO", false);
    this._hide_warn = envBoolean("HIDE_WARN", false);
    this._hide_error = envBoolean("HIDE_ERROR", false);
  }

  /**
   * Add a logging transport.
   *
   * @param {object} transport
   * @returns {Logger}
   */
  addTransport(transport) {
    if (!transport || typeof transport.output !== "function") {
      throw new TypeError(
        "Logger transport must implement an output() method."
      );
    }

    this._transports.push(transport);

    if (!this._buffering) {
      this._flush();
    }

    return this;
  }

  /**
   * Remove all logging transports.
   *
   * @returns {Logger}
   */
  clearTransports() {
    this._transports = [];

    return this;
  }

  /**
   * Set logging context.
   *
   * @param {object} context
   * @returns {Logger}
   */
  setContext(context = {}) {
    if (Object.hasOwn(context, "tenant_id")) {
      this._data.tenant_id = context.tenant_id ?? "";
    }

    if (Object.hasOwn(context, "user_id")) {
      this._data.user_id = context.user_id ?? "";
    }

    if (Object.hasOwn(context, "session_id")) {
      this._data.session_id = context.session_id ?? "";
    }

    return this;
  }

  /**
   * Clear logging context.
   *
   * @returns {Logger}
   */
  clearContext() {
    this._data.tenant_id = "";
    this._data.user_id = "";
    this._data.session_id = "";

    return this;
  }

  /**
   * Get buffering status.
   *
   * @returns {boolean}
   */
  get buffering() {
    return this._buffering;
  }

  /**
   * Set buffering status.
   *
   * Disabling buffering flushes pending entries
   * when transports are available.
   *
   * @param {boolean} value
   */
  set buffering(value) {
    if (typeof value !== "boolean") {
      throw new TypeError("Buffering must be a Boolean.");
    }

    this._buffering = value;

    if (!value) {
      this._flush();
    }
  }

  /**
   * Get the number of buffered log entries.
   *
   * @returns {number}
   */
  get bufferLength() {
    return this._buffer.length;
  }

  /**
   * Flush buffered log entries to all transports.
   *
   * Retains entries when no transports are available.
   *
   * @returns {Logger}
   */
  _flush() {
    if (this._buffering || this._transports.length === 0) {
      return this;
    }

    const entries = this._buffer.splice(0);

    for (const data of entries) {
      this._dispatch(data);
    }

    return this;
  }

  /**
   * Send a log entry to all transports.
   *
   * @param {object} data
   */
  _dispatch(data) {
    for (const transport of this._transports) {
      try {
        Promise.resolve(transport.output({ ...data })).catch((error) => {
          console.error("Log transport error:", error);
        });
      } catch (error) {
        console.error("Log transport error:", error);
      }
    }
  }

  /**
   * Create and send or buffer a log entry.
   *
   * @param {string} method
   * @param {string} label
   * @param {*} message
   */
  _output(method, label, message) {
    const data = {
      method,
      label,
      message,
      timestamp: new Date().toISOString(),
      tenant_id: this._data.tenant_id,
      user_id: this._data.user_id,
      session_id: this._data.session_id,
    };

    if (this._buffering || this._transports.length === 0) {
      this._buffer.push(data);
    } else {
      this._dispatch(data);
    }
  }

  /**
   * Log debug message.
   */
  debug(label = "", message = "") {
    if (!this._hide_debug) {
      this._output("debug", label, message);
    }
  }

  /**
   * Log informational message.
   */
  info(label = "", message = "") {
    if (!this._hide_info) {
      this._output("info", label, message);
    }
  }

  /**
   * Log warning message.
   */
  warn(label = "", message = "") {
    if (!this._hide_warn) {
      this._output("warn", label, message);
    }
  }

  /**
   * Log error message.
   */
  error(label = "", message = "") {
    if (!this._hide_error) {
      this._output("error", label, message);
    }
  }

  /*
   * Context accessors.
   */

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

const logger = new Logger();

module.exports = {
  Logger,
  logger,
};
