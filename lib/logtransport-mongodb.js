"use strict";

const { cfgString, cfgBoolean } = require("./config");
const { logger } = require("./logger");
const dbConnection = require("./db-connection");

class MongoDBLogTransport {
  _database = null;
  _collection = null;
  _indexesPromise = null;
  _isReady = false;

  constructor() {
    const database = cfgString("LOG_DATABASE");
    const collection = cfgString("LOG_COLLECTION");

    if (typeof database !== "string" || !database.trim()) {
      throw new TypeError("MongoDBLogTransport requires LOG_DATABASE.");
    }

    if (typeof collection !== "string" || !collection.trim()) {
      throw new TypeError("MongoDBLogTransport requires LOG_COLLECTION.");
    }

    if (!dbConnection.connected) {
      throw new Error(
        "MongoDBLogTransport requires an active database connection."
      );
    }

    this._database = dbConnection.connection.useDb(database.trim(), {
      useCache: true,
    });

    this._collection = this._database.collection(collection.trim());
  }

  get ready() {
    return this._isReady;
  }

  async initialize() {
    await this._ensureIndexes();

    return this;
  }

  async _ensureIndexes() {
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
    try {
      await this._ensureIndexes();

      return await this._collection.insertOne(this._buildDocument(data));
    } catch (error) {
      // Do not use logger.error() here.
      // This could cause recursive logging failures.
      console.error("MongoDBLogTransport error:", error);

      return null;
    }
  }
}

// Self-register the transport.
let mongoDBLogTransport = null;

if (cfgBoolean("LOG_MONGODB", false)) {
  mongoDBLogTransport = new MongoDBLogTransport();

  logger.addTransport(mongoDBLogTransport);
}

module.exports = {
  MongoDBLogTransport,
  mongoDBLogTransport,
};
