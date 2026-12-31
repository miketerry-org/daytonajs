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

  _hide_setup = false;
  _hide_debug = false;
  _hide_info = false;
  _hide_warn = false;
  _hide_error = false;

  constructor() {
    this._hide_setup = envBoolean("HIDE_SETUP", false);
    this._hide_debug = envBoolean("HIDE_DEBUG", false);
    this._hide_info = envBoolean("HIDE_INFO", false);
    this._hide_warn = envBoolean("HIDE_WARN", false);
    this._hide_error = envBoolean("HIDE_ERROR", false);
  }

  /**
   * Add a logging transport.
   *
   * @param {object} transport
   */
  addTransport(transport) {
    if (!transport || typeof transport.output !== "function") {
      throw new TypeError("A logging transport must implement output(data).");
    }

    this._transports.push(transport);

    if (!this._buffering) {
      this._flush();
    }

    return this;
  }

  /**
   * Remove all logging transports.
   */
  clearTransports() {
    this._transports = [];
    return this;
  }

  /**
   * Set logging context.
   *
   * @param {object} context
   */
  setContext(context = {}) {
    if (!context || typeof context !== "object") {
      throw new TypeError("Logging context must be an object.");
    }

    for (const key of ["tenant_id", "user_id", "session_id"]) {
      if (Object.hasOwn(context, key)) {
        this._data[key] = context[key] ?? "";
      }
    }

    return this;
  }

  /**
   * Clear logging context.
   */
  clearContext() {
    this._data = {
      tenant_id: "",
      user_id: "",
      session_id: "",
    };

    return this;
  }

  /**
   * Get or set buffering.
   *
   * @param {boolean} value
   */
  set buffering(value) {
    this._buffering = Boolean(value);

    if (!this._buffering) {
      this._flush();
    }
  }

  get buffering() {
    return this._buffering;
  }

  /**
   * Return the number of buffered entries.
   *
   * @returns {number}
   */
  get bufferLength() {
    return this._buffer.length;
  }

  /**
   * Flush buffered entries to registered transports.
   */
  _flush() {
    if (
      this._buffering ||
      this._transports.length === 0 ||
      this._buffer.length === 0
    ) {
      return;
    }

    const entries = this._buffer.splice(0);

    for (const data of entries) {
      this._dispatch(data);
    }
  }

  /**
   * Send an entry to all registered transports.
   *
   * @param {object} data
   */
  _dispatch(data) {
    for (const transport of this._transports) {
      try {
        const result = transport.output({ ...data });

        if (result && typeof result.then === "function") {
          result.catch((error) => {
            console.error("Logging transport failed:", error);
          });
        }
      } catch (error) {
        console.error("Logging transport failed:", error);
      }
    }
  }

  /**
   * Create and output a log entry.
   *
   * @param {string} method
   * @param {string} label
   * @param {string} message
   */
  _output(method, label = "", message = "") {
    const data = {
      method,
      label,
      message,
      timestamp: new Date().toISOString(),
      ...this._data,
    };

    if (this._buffering || this._transports.length === 0) {
      this._buffer.push(data);
      return;
    }

    this._dispatch(data);
  }

  /**
   * Log application setup information.
   *
   * @param {string} label
   * @param {string} message
   */
  setup(label = "", message = "") {
    if (this._hide_setup) {
      return;
    }

    this._output("setup", label, message);
  }

  /**
   * Log temporary development debug information.
   *
   * Throw an error when debug logging is disabled.
   * The error identifies the original calling location
   * without including a stack trace.
   *
   * @param {string} label
   * @param {string} message
   */
  debug(label = "", message = "") {
    if (this._hide_debug) {
      const error = new Error();

      Error.captureStackTrace(error, this.debug);

      const stack = error.stack || "";
      const caller = stack.split("\n")[1]?.trim() || "Unknown location";

      throw new Error(
        `Debug logging is disabled. ` +
          `Remove this debug() statement or enable HIDE_DEBUG=false. ` +
          `Called from: ${caller}`
      );
    }

    this._output("debug", label, message);
  }

  /**
   * Log informational messages.
   *
   * @param {string} label
   * @param {string} message
   */
  info(label = "", message = "") {
    if (this._hide_info) {
      return;
    }

    this._output("info", label, message);
  }

  /**
   * Log warning messages.
   *
   * @param {string} label
   * @param {string} message
   */
  warn(label = "", message = "") {
    if (this._hide_warn) {
      return;
    }

    this._output("warn", label, message);
  }

  /**
   * Log error messages.
   *
   * @param {string} label
   * @param {string} message
   */
  error(label = "", message = "") {
    if (this._hide_error) {
      return;
    }

    this._output("error", label, message);
  }

  /**
   * Get or set tenant ID.
   */
  set tenant_id(value) {
    this._data.tenant_id = value ?? "";
  }

  get tenant_id() {
    return this._data.tenant_id;
  }

  /**
   * Get or set user ID.
   */
  set user_id(value) {
    this._data.user_id = value ?? "";
  }

  get user_id() {
    return this._data.user_id;
  }

  /**
   * Get or set session ID.
   */
  set session_id(value) {
    this._data.session_id = value ?? "";
  }

  get session_id() {
    return this._data.session_id;
  }
}

const logger = new Logger();

module.exports = {
  Logger,
  logger,
};
