// logger.js:

"use strict";

class Logger {
  _transports = [];

  constructor() {}

  addTransport(transport = undefined) {
    this._transports.push(transport);
  }

  debug(name = "", value = undefined, isPublic = true) {
    this.output("debug", name, value, isPublic);
  }

  info(name = "", value = undefined, isPublic = true) {
    this.output("info", name, value, isPublic);
  }

  error(name = "", value = undefined, isPublic = true) {
    this.output("error", name, value, isPublic);
  }

  output(method = "", name = "", value = undefined, isPublic = true) {
    if (isPublic) {
      console.log(`${method} ${name}: ${value}`);
    } else {
      console.log(`${method} ${name}: ***`);
    }
  }
}

// create global logger instance
const logger = new Logger();

module.exports = { logger, Logger };
