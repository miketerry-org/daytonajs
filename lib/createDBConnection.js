// createDBConnection.js:

"use strict";

const { logger } = require("./logger");
const mongoose = require("mongoose");
const { envString, envNumber } = require("./utils");

/**
 * Creates a MongoDB database connection.
 *
 * Required environment variables:
 *
 * MONGODB_URI
 * MONGODB_DATABASE
 *
 * Optional environment variables:
 *
 * MONGODB_MAX_POOL_SIZE
 * MONGODB_MIN_POOL_SIZE
 * MONGODB_SERVER_SELECTION_TIMEOUT
 * MONGODB_SOCKET_TIMEOUT
 * MONGODB_CONNECT_TIMEOUT
 */
async function createDBConnection() {
  const uri = envString("MONGODB_URI", null, false);
  const database = envString("MONGODB_DATABASE");

  if (!uri) {
    throw new Error("MONGODB_URI environment variable is required.");
  }

  if (!database) {
    throw new Error("MONGODB_DATABASE environment variable is required.");
  }

  // Reuse an existing connection if already connected.
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const options = {
    dbName: database,

    maxPoolSize: envNumber("MONGODB_MAX_POOL_SIZE", 10),
    minPoolSize: envNumber("MONGODB_MIN_POOL_SIZE", 0),

    serverSelectionTimeoutMS: envNumber(
      "MONGODB_SERVER_SELECTION_TIMEOUT",
      5000
    ),

    socketTimeoutMS: envNumber("MONGODB_SOCKET_TIMEOUT", 45000),

    connectTimeoutMS: envNumber("MONGODB_CONNECT_TIMEOUT", 10000),
  };

  try {
    await mongoose.connect(uri, options);

    console.log(`MongoDB connected: ${database}`);

    return mongoose.connection;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    throw error;
  }
}

module.exports = { createDBConnection };
