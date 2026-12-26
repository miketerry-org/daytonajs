// logtransport-knex.js:

"use strict";

const { randomUUID } = require("crypto");

class KnexLogTransport {
  _knex = null;
  _table = "logs";
  _tablePromise = null;

  constructor(knex, table = "logs") {
    if (!knex || typeof knex !== "function") {
      throw new TypeError("KnexLogTransport requires a valid Knex instance.");
    }

    if (typeof table !== "string" || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(table)) {
      throw new TypeError("KnexLogTransport requires a valid table name.");
    }

    this._knex = knex;
    this._table = table;
  }

  /**
   * Creates the log table and indexes if necessary.
   *
   * @returns {Promise<void>}
   */
  async _ensureTable() {
    if (!this._tablePromise) {
      this._tablePromise = (async () => {
        const exists = await this._knex.schema.hasTable(this._table);

        if (!exists) {
          await this._knex.schema.createTable(this._table, (table) => {
            table.string("id", 36).primary();

            table.string("method", 20);
            table.string("label", 255);
            table.text("message");

            table.timestamp("timestamp");

            table.string("tenant_id", 255);
            table.string("user_id", 255);
            table.string("session_id", 255);

            table.index(["tenant_id"]);
            table.index(["user_id"]);
            table.index(["session_id"]);
            table.index(["timestamp"]);
            table.index(["method"]);
            table.index(["label"]);
          });
        }
      })().catch((error) => {
        this._tablePromise = null;
        throw error;
      });
    }

    return this._tablePromise;
  }

  /**
   * Builds a database record from a log entry.
   *
   * @param {object} data
   * @returns {object}
   */
  _buildDocument(data = {}) {
    return {
      id: randomUUID(),
      method: data.method ?? null,
      label: data.label ?? null,
      message: data.message ?? null,
      timestamp: data.timestamp ?? null,
      tenant_id: data.tenant_id ?? null,
      user_id: data.user_id ?? null,
      session_id: data.session_id ?? null,
    };
  }

  /**
   * Inserts a log entry into the database.
   *
   * @param {object} data
   * @returns {Promise<*>}
   */
  async output(data = {}) {
    try {
      await this._ensureTable();

      const document = this._buildDocument(data);

      return await this._knex(this._table).insert(document);
    } catch (error) {
      console.error("KnexLogTransport error:", error);
      return null;
    }
  }
}

module.exports = { KnexLogTransport };
