// dbConnection.js:

"use strict";

const mongoose = require("mongoose");
const { logger } = require("./logger");
const { cfgString, cfgNumber } = require("./cfgValues");

// --------------------------------------------------
// Database Connection
// --------------------------------------------------

class DBConnection {
  constructor() {
    this._connection = mongoose.connection;
    this._connecting = null;
  }

  // ------------------------------------------------
  // Connect
  // ------------------------------------------------

  async connect() {
    if (this.connected) {
      return this;
    }

    if (this._connecting) {
      return this._connecting;
    }

    const uri = cfgString("MONGODB_URI", null, true);
    const database = cfgString("MONGODB_DATABASE");

    if (!uri) {
      throw new Error("MONGODB_URI is required.");
    }

    if (!database) {
      throw new Error("MONGODB_DATABASE is required.");
    }

    const options = {
      dbName: database,
      maxPoolSize: cfgNumber("MONGODB_MAX_POOL_SIZE", 10),
      minPoolSize: cfgNumber("MONGODB_MIN_POOL_SIZE", 0),

      serverSelectionTimeoutMS: cfgNumber(
        "MONGODB_SERVER_SELECTION_TIMEOUT",
        5000
      ),

      socketTimeoutMS: cfgNumber("MONGODB_SOCKET_TIMEOUT", 45000),
      connectTimeoutMS: cfgNumber("MONGODB_CONNECT_TIMEOUT", 10000),
    };

    this._connecting = mongoose
      .connect(uri, options)
      .then(() => {
        logger.setup("MongoDB connected", database);
        return this;
      })
      .catch((error) => {
        logger.error("MongoDB connection failed", error.message);
        throw error;
      })
      .finally(() => {
        this._connecting = null;
      });

    return this._connecting;
  }

  // ------------------------------------------------
  // On Connected
  // ------------------------------------------------

  async onConnected(callback) {
    if (typeof callback !== "function") {
      throw new TypeError("callback must be a function.");
    }

    if (!this.connected) {
      await this.connect();
    }

    return await callback(this);
  }

  // ------------------------------------------------
  // Disconnect
  // ------------------------------------------------

  async disconnect() {
    if (this._connecting) {
      await this._connecting;
    }

    if (this._connection.readyState !== 0) {
      await mongoose.disconnect();
      logger.info("MongoDB disconnected");
    }
  }

  // ------------------------------------------------
  // Connection Status
  // ------------------------------------------------

  get connected() {
    return this._connection.readyState === 1;
  }

  get connecting() {
    return this._connection.readyState === 2;
  }

  get connection() {
    return this._connection;
  }

  get db() {
    return this._connection.db;
  }

  // ------------------------------------------------
  // Database Operations
  // ------------------------------------------------

  collection(name) {
    if (!this.connected) {
      throw new Error("MongoDB is not connected.");
    }

    return this._connection.collection(name);
  }
}

// --------------------------------------------------
// Initialize and Export
// --------------------------------------------------

module.exports = new DBConnection();
