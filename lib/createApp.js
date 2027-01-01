// createApp.js:

"use strict";

const { logger } = require("./logger");
const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const { csrfSync } = require("csrf-sync");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const { engine } = require("express-handlebars");
const path = require("node:path");

const { tenantsMiddleware } = require("./middleware-tenants");
const { translateLocalCNames } = require("./middleware-cnames");

const { cfgString, cfgNumber, cfgBoolean } = require("./cfgValues");
const { findFiles } = require("./utils");

/**
 * Creates and configures an Express application.
 *
 * The database connection must already be connected.
 *
 * @param {object} dbConnection
 * @returns {Promise<object>}
 */
async function createApp(dbConnection) {
  /*
   * Validate the database connection.
   */
  if (
    !dbConnection ||
    !dbConnection.db ||
    typeof dbConnection.getClient !== "function" ||
    dbConnection.readyState !== 1
  ) {
    throw new Error(
      "A valid, connected Mongoose database connection is required."
    );
  }

  /*
   * Environment configuration.
   */
  const environment = cfgString("NODE_ENV", "development");
  const production = environment === "production";

  /*
   * General application configuration.
   */
  const trustProxy = cfgBoolean("TRUST_PROXY", false);

  /*
   * Middleware configuration.
   */
  const sessionEnabled = cfgBoolean("SESSION_ENABLED", true);
  const csrfEnabled = cfgBoolean("CSRF_ENABLED", true);
  const helmetEnabled = cfgBoolean("HELMET_ENABLED", true);
  const compressionEnabled = cfgBoolean("COMPRESSION_ENABLED", true);
  const rateLimitEnabled = cfgBoolean("RATE_LIMIT_ENABLED", true);
  const bodyParserEnabled = cfgBoolean("BODY_PARSER_ENABLED", true);
  const staticEnabled = cfgBoolean("STATIC_ENABLED", true);
  const tenantsEnabled = cfgBoolean("TENANTS_ENABLED");

  /*
   * Handlebars configuration.
   */
  const viewsDirectory = cfgString("VIEWS_DIRECTORY", "views");

  const viewExtension = cfgString("VIEW_EXTENSION", "hbs")
    .trim()
    .replace(/^\./, "");

  const viewCache = cfgBoolean("VIEW_CACHE", production);

  const handlebarsLayoutsEnabled = cfgBoolean(
    "HANDLEBARS_LAYOUTS_ENABLED",
    true
  );

  const handlebarsDefaultLayout = cfgString(
    "HANDLEBARS_DEFAULT_LAYOUT",
    "main"
  );

  const handlebarsLayoutsDirectory = cfgString(
    "HANDLEBARS_LAYOUTS_DIRECTORY",
    "views/layouts"
  );

  const handlebarsPartialsDirectory = cfgString(
    "HANDLEBARS_PARTIALS_DIRECTORY",
    "views/partials"
  );

  /*
   * Session configuration.
   */
  const sessionSecret = cfgString("SESSION_SECRET", "", false);
  const sessionName = cfgString("SESSION_NAME", "app.sid");
  const sessionMaxAge = cfgNumber("SESSION_MAX_AGE", 86400000);
  const sessionCollection = cfgString("SESSION_COLLECTION", "sessions");
  const sessionSecure = cfgBoolean("SESSION_SECURE", production);
  const sessionSameSite = cfgString("SESSION_SAME_SITE", "lax").toLowerCase();
  const sessionRolling = cfgBoolean("SESSION_ROLLING", false);

  /*
   * Rate-limit configuration.
   */
  const rateLimitWindowMs = cfgNumber("RATE_LIMIT_WINDOW_MS", 900000);
  const rateLimitMax = cfgNumber("RATE_LIMIT_MAX", 100);

  /*
   * Request body configuration.
   */
  const jsonLimit = cfgString("JSON_LIMIT", "1mb");
  const urlencodedLimit = cfgString("URLENCODED_LIMIT", "1mb");

  /*
   * Static file configuration.
   */
  const staticDirectory = cfgString("STATIC_DIRECTORY", "public");

  /*
   * Route configuration.
   */
  const routesDirectory = cfgString("ROUTES_PATH", "routes");

  /*
   * Validate Handlebars configuration.
   */
  if (!viewsDirectory.trim()) {
    throw new Error("VIEWS_DIRECTORY cannot be empty.");
  }

  if (!/^[a-zA-Z0-9]+$/.test(viewExtension)) {
    throw new Error("VIEW_EXTENSION contains invalid characters.");
  }

  if (!handlebarsLayoutsDirectory.trim()) {
    throw new Error("HANDLEBARS_LAYOUTS_DIRECTORY cannot be empty.");
  }

  if (!handlebarsPartialsDirectory.trim()) {
    throw new Error("HANDLEBARS_PARTIALS_DIRECTORY cannot be empty.");
  }

  if (handlebarsLayoutsEnabled && !handlebarsDefaultLayout.trim()) {
    throw new Error(
      "HANDLEBARS_DEFAULT_LAYOUT cannot be empty when layouts are enabled."
    );
  }

  /*
   * Validate session configuration.
   */
  if (sessionEnabled) {
    if (sessionSecret.length < 32) {
      throw new Error("SESSION_SECRET must contain at least 32 characters.");
    }

    if (!sessionName.trim()) {
      throw new Error("SESSION_NAME cannot be empty.");
    }

    if (!sessionCollection.trim()) {
      throw new Error("SESSION_COLLECTION cannot be empty.");
    }

    if (!Number.isSafeInteger(sessionMaxAge) || sessionMaxAge <= 0) {
      throw new Error("SESSION_MAX_AGE must be a positive integer.");
    }

    if (!["strict", "lax", "none"].includes(sessionSameSite)) {
      throw new Error("SESSION_SAME_SITE must be strict, lax, or none.");
    }

    if (sessionSameSite === "none" && !sessionSecure) {
      throw new Error(
        "SESSION_SECURE must be true when SESSION_SAME_SITE is none."
      );
    }
  }

  if (csrfEnabled && !sessionEnabled) {
    throw new Error("CSRF protection requires SESSION_ENABLED to be true.");
  }

  /*
   * Validate rate-limit configuration.
   */
  if (
    rateLimitEnabled &&
    (!Number.isFinite(rateLimitWindowMs) || rateLimitWindowMs <= 0)
  ) {
    throw new Error("RATE_LIMIT_WINDOW_MS must be a positive number.");
  }

  if (
    rateLimitEnabled &&
    (!Number.isSafeInteger(rateLimitMax) || rateLimitMax <= 0)
  ) {
    throw new Error("RATE_LIMIT_MAX must be a positive integer.");
  }

  if (!routesDirectory.trim()) {
    throw new Error("ROUTES_PATH cannot be empty.");
  }

  /*
   * Resolve application directories.
   */
  const viewsPath = path.resolve(process.cwd(), viewsDirectory);
  const layoutsPath = path.resolve(process.cwd(), handlebarsLayoutsDirectory);
  const partialsPath = path.resolve(process.cwd(), handlebarsPartialsDirectory);
  const staticPath = path.resolve(process.cwd(), staticDirectory);
  const routesPath = path.resolve(process.cwd(), routesDirectory);

  /*
   * Create the Express application.
   */
  const app = express();

  /*
   * Express configuration.
   */
  app.disable("x-powered-by");

  app.set("env", environment);
  app.set("trust proxy", trustProxy);

  /*
   * Database connection.
   */
  app.connection = dbConnection;
  app.locals.dbConnection = dbConnection;

  /*
   * Application locals.
   */
  app.locals.environment = environment;
  app.locals.production = production;

  app.locals.sessionEnabled = sessionEnabled;
  app.locals.csrfEnabled = csrfEnabled;
  app.locals.tenantsEnabled = tenantsEnabled;

  /*
   * Express-Handlebars integration.
   */
  app.engine(
    viewExtension,
    engine({
      extname: `.${viewExtension}`,
      defaultLayout: handlebarsLayoutsEnabled ? handlebarsDefaultLayout : false,
      layoutsDir: layoutsPath,
      partialsDir: partialsPath,
      helpers: createApp.handlebarsHelpers || {},
    })
  );

  app.set("views", viewsPath);
  app.set("view engine", viewExtension);
  app.set("view cache", viewCache);

  /*
   * Expose view configuration.
   */
  app.locals.viewsDirectory = viewsPath;
  app.locals.viewExtension = viewExtension;
  app.locals.viewCache = viewCache;

  app.locals.handlebarsLayoutsEnabled = handlebarsLayoutsEnabled;
  app.locals.handlebarsDefaultLayout = handlebarsDefaultLayout;

  app.locals.handlebarsLayoutsDirectory = layoutsPath;
  app.locals.handlebarsPartialsDirectory = partialsPath;

  /*
   * Database middleware factory.
   *
   * The closure retains the database connection and makes
   * it available to every incoming HTTP request.
   */
  const attachDatabase = (connection) => {
    return (req, res, next) => {
      req.db = connection;
      req.dbConnection = connection;

      logger.info("database attached");

      next();
    };
  };

  app.use(attachDatabase(dbConnection));

  /*
   * Local CNAME translation.
   *
   * This middleware is used during development to fake
   * DNS CNAME resolution.
   */
  app.use(translateLocalCNames);

  /*
   * Security headers.
   */
  if (helmetEnabled) {
    app.use(helmet());
  }

  /*
   * Compression.
   */
  if (compressionEnabled) {
    app.use(compression());
  }

  /*
   * Rate limiting.
   */
  if (rateLimitEnabled) {
    app.use(
      rateLimit({
        windowMs: rateLimitWindowMs,
        limit: rateLimitMax,
        standardHeaders: true,
        legacyHeaders: false,
        message: "Too many requests. Please try again later.",
      })
    );
  }

  /*
   * Request body parsers.
   */
  if (bodyParserEnabled) {
    app.use(
      express.json({
        limit: jsonLimit,
      })
    );

    app.use(
      express.urlencoded({
        extended: true,
        limit: urlencodedLimit,
      })
    );
  }

  /*
   * Cookie parser.
   */
  app.use(cookieParser());

  /*
   * MongoDB session store.
   */
  if (sessionEnabled) {
    const sessionStore = MongoStore.create({
      clientPromise: Promise.resolve(dbConnection.getClient()),
      dbName: dbConnection.db.databaseName,
      collectionName: sessionCollection,
      ttl: Math.floor(sessionMaxAge / 1000),
      autoRemove: "native",
    });

    app.use(
      session({
        name: sessionName,
        secret: sessionSecret,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        rolling: sessionRolling,
        cookie: {
          httpOnly: true,
          secure: sessionSecure,
          sameSite: sessionSameSite,
          maxAge: sessionMaxAge,
          path: "/",
        },
      })
    );

    app.locals.sessionStore = sessionStore;
  }

  /*
   * CSRF protection.
   */
  if (csrfEnabled) {
    const { csrfSynchronisedProtection } = csrfSync({
      getTokenFromRequest: (req) => {
        if (req.body && req.body._csrf) {
          return req.body._csrf;
        }

        return req.get("x-csrf-token");
      },
    });

    app.use(csrfSynchronisedProtection);

    /*
     * Make the CSRF token available to templates.
     */
    app.use((req, res, next) => {
      res.locals.csrfToken = req.csrfToken();
      next();
    });
  }

  /*
   * Multi-tenant support.
   */
  if (tenantsEnabled) {
    app.use(tenantsMiddleware);
  }

  /*
   * Static files.
   */
  if (staticEnabled) {
    app.use(
      express.static(staticPath, {
        index: false,
        dotfiles: "deny",
        fallthrough: true,
      })
    );
  }

  /*
   * Load and register Express routers.
   *
   * Route modules must export an Express Router:
   *
   * const router = require("express").Router();
   *
   * router.get("/", handler);
   *
   * module.exports = router;
   *
   * Files are discovered recursively and mounted in the
   * order returned by findFiles().
   */
  const routeFiles = findFiles(routesPath, "*.js", true);

  logger.info("routes.length", routeFiles.length);

  if (routeFiles.length === 0) {
    throw new Error(
      `No route modules found in routes directory: ${routesPath}`
    );
  }

  /*
   * Register route modules.
   */
  for (const file of routeFiles) {
    const routeFile = path.resolve(routesPath, file);

    logger.info("routeFile", routeFile);

    const router = require(routeFile);

    if (typeof router !== "function") {
      throw new TypeError(
        `Route module must export an Express Router: ${routeFile}`
      );
    }

    app.use(router);
  }

  /*
   * 404 handler.
   */
  app.use((req, res) => {
    res.status(404).send("Not Found");
  });

  /*
   * Central error handler.
   */
  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    const errorStatus = Number(error.status || error.statusCode);

    const status =
      Number.isInteger(errorStatus) && errorStatus >= 400 && errorStatus <= 599
        ? errorStatus
        : 500;

    logger.error(`${req.method} ${req.originalUrl}:`, error);

    let message = "Internal Server Error";

    if (status === 403) {
      message = "Forbidden";
    } else if (status < 500) {
      message = error.message || "Request Error";
    }

    return res
      .status(status)
      .send(production && status >= 500 ? "Internal Server Error" : message);
  });

  return app;
}

/*
 * Register application-wide Handlebars helpers here.
 */
createApp.handlebarsHelpers = {};

/*
 * Export the application factory.
 */
module.exports = { createApp };
