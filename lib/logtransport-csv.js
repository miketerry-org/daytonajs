// logtransport-csv.js

"use strict";

const fs = require("fs");
const path = require("path");

class CSVLogTransport {
  _filename = "";

  _header = [
    "method",
    "label",
    "message",
    "timestamp",
    "tenant_id",
    "user_id",
    "session_id",
  ];

  constructor(filename = "") {
    this._filename = filename || "output.csv";
  }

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
    const directory = path.dirname(this._filename);

    await fs.promises.mkdir(directory, { recursive: true });

    try {
      await fs.promises.access(this._filename, fs.constants.F_OK);
    } catch {
      const header = this._header.join(",") + "\n";

      await fs.promises.writeFile(this._filename, header, "utf8");
    }
  }

  /**
   * Appends a log entry to the CSV file.
   *
   * @param {object} data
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

module.exports = { CSVLogTransport };
