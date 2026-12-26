// logtransport-mongodb.js:

"use strict";

const mongoose = require("mongoose");

class MongoDBLogTransport {
  _database = null;
  _collection = null;
  _indexesPromise = null;

  constructor(database = "", collection = "") {
    if (typeof database !== "string" || !database.trim()) {
      throw new TypeError("MongoDBLogTransport requires a database name.");
    }

    if (typeof collection !== "string" || !collection.trim()) {
      throw new TypeError("MongoDBLogTransport requires a collection name.");
    }

    if (mongoose.connection.readyState !== 1) {
      throw new Error(
        "MongoDBLogTransport requires an active MongoDB connection."
      );
    }

    this._database = mongoose.connection.useDb(database, { useCache: true });

    this._collection = this._database.collection(collection);
  }

  /**
   * Creates the required collection indexes.
   *
   * @returns {Promise<void>}
   */
  async _ensureIndexes() {
    if (!this._indexesPromise) {
      this._indexesPromise = Promise.all([
        this._collection.createIndex({ method: 1 }),
        this._collection.createIndex({ label: 1 }),
        this._collection.createIndex({ timestamp: 1 }),
        this._collection.createIndex({ tenant_id: 1 }),
        this._collection.createIndex({ user_id: 1 }),
        this._collection.createIndex({ session_id: 1 }),
      ]).catch((error) => {
        this._indexesPromise = null;
        throw error;
      });
    }

    return this._indexesPromise;
  }

  /**
   * Builds a MongoDB document from a log entry.
   *
   * @param {object} data
   * @returns {object}
   */
  _buildDocument(data = {}) {
    return {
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
   * Inserts a log entry into MongoDB.
   *
   * @param {object} data
   * @returns {Promise<*>}
   */
  async output(data = {}) {
    try {
      await this._ensureIndexes();

      const document = this._buildDocument(data);

      return await this._collection.insertOne(document);
    } catch (error) {
      console.error("MongoDBLogTransport error:", error);
      return null;
    }
  }
}

module.exports = { MongoDBLogTransport };
