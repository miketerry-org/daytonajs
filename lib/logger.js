// logger.js:

"use strict";

class Logger {
  _data = {
    tenant_id: "",
    user_id: "",
    session_id: "",
  };

  _transports = [];

  constructor() {}

  addTransport(transport) {
    console.info("here 1");
    if (!transport || typeof transport.output !== "function") {
      throw new TypeError(
        "Logger transport must implement an output() method."
      );
    }

    this._transports.push(transport);
    console.log("transports.length", this._transports.length);

    return this;
  }

  clearTransports() {
    this._transports = [];
    return this;
  }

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

  clearContext() {
    this._data.tenant_id = "";
    this._data.user_id = "";
    this._data.session_id = "";

    return this;
  }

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

const logger = new Logger();

module.exports = {
  Logger,
  logger,
};
