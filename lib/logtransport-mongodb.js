// logtransport-mongodb.js:

"use strict";

const { cfgString } = require("./cfgValues");
const dbConnection = require("./db-connection");

class MongoDBLogTransport {
  _database = null;
  _collection = null;
  _indexesPromise = null;
  _isReady = false;

  constructor() {
    const database = (cfgString("LOG_DATABASE") || "").trim();
    const collection = (cfgString("LOG_COLLECTION") || "").trim();

    // MongoDB logging is optional.
    if (!database || !collection) {
      return;
    }

    if (!dbConnection.connected) {
      throw new Error(
        "MongoDBLogTransport requires an active database connection."
      );
    }

    this._database = dbConnection.connection.useDb(database, {
      useCache: true,
    });

    this._collection = this._database.collection(collection);
  }

  get enabled() {
    return this._collection !== null;
  }

  get ready() {
    return this._isReady;
  }

  async initialize() {
    if (!this.enabled) {
      return this;
    }

    await this._ensureIndexes();

    return this;
  }

  async _ensureIndexes() {
    if (!this.enabled) {
      return;
    }

    if (!this._indexesPromise) {
      this._indexesPromise = Promise.all([
        this._collection.createIndex({ method: 1 }),
        this._collection.createIndex({ label: 1 }),
        this._collection.createIndex({ timestamp: 1 }),
        this._collection.createIndex({ tenant_id: 1 }),
        this._collection.createIndex({ user_id: 1 }),
        this._collection.createIndex({ session_id: 1 }),
      ])
        .then(() => {
          this._isReady = true;
        })
        .catch((error) => {
          this._indexesPromise = null;
          this._isReady = false;

          throw error;
        });
    }

    return this._indexesPromise;
  }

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

  async output(data = {}) {
    if (!this.enabled) {
      return null;
    }

    try {
      await this._ensureIndexes();

      return await this._collection.insertOne(this._buildDocument(data));
    } catch (error) {
      // Avoid recursive logging.
      console.error("MongoDBLogTransport error:", error);

      return null;
    }
  }
}

module.exports = new MongoDBLogTransport();
