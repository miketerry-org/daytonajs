// logtransport-csv.js:

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const { cfgString, cfgBoolean } = require("./config");
const { logger } = require("./logger");

class CSVLogTransport {
  _filename = path.resolve(cfgString("LOG_FILENAME", "output.csv"));

  _header = [
    "method",
    "label",
    "message",
    "timestamp",
    "tenant_id",
    "user_id",
    "session_id",
  ];

  _initializePromise = null;

  constructor() {}

  /**
   * Converts a value into a properly escaped CSV field.
   *
   * @param {*} value
   * @returns {string}
   */
  _escape(value) {
    if (value === null || value === undefined) {
      return "";
    }

    const text = String(value);

    if (/[",\r\n]/.test(text)) {
      return `"${text.replace(/"/g, '""')}"`;
    }

    return text;
  }

  /**
   * Builds a CSV line using the specified field order.
   *
   * @param {object} data
   * @returns {string}
   */
  _buildLine(data = {}) {
    const fields = [
      data.method,
      data.label,
      data.message,
      data.timestamp,
      data.tenant_id,
      data.user_id,
      data.session_id,
    ];

    return fields.map((value) => this._escape(value)).join(",") + "\n";
  }

  /**
   * Initializes the CSV file with its header if necessary.
   *
   * @returns {Promise<void>}
   */
  async _initialize() {
    if (!this._initializePromise) {
      this._initializePromise = (async () => {
        const directory = path.dirname(this._filename);

        await fs.promises.mkdir(directory, { recursive: true });

        try {
          await fs.promises.access(this._filename, fs.constants.F_OK);
        } catch {
          const header = this._header.join(",") + "\n";

          await fs.promises
            .writeFile(this._filename, header, {
              encoding: "utf8",
              flag: "wx",
            })
            .catch(async (error) => {
              if (error.code !== "EEXIST") {
                throw error;
              }
            });
        }
      })().catch((error) => {
        this._initializePromise = null;
        throw error;
      });
    }

    return this._initializePromise;
  }

  /**
   * Appends a log entry to the CSV file.
   *
   * @param {object} data
   * @returns {Promise<void>}
   */
  async output(data = {}) {
    try {
      await this._initialize();

      await fs.promises.appendFile(
        this._filename,
        this._buildLine(data),
        "utf8"
      );
    } catch (error) {
      console.error("CSVLogTransport error:", error);
    }
  }
}

// Self-register the transport.
if (cfgBoolean("LOG_CSV", false)) {
  logger.addTransport(new CSVLogTransport());
}

module.exports = { CSVLogTransport };
