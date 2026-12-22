// createExpressApp.js

"use strict";

const express = require("express");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const { csrfSync } = require("csrf-sync");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const { engine } = require("express-handlebars");
const path = require("path");

const { tenants } = require("./tenants");
const { envBoolean, envString, envNumber } = require("./utils");

async function createExpressApp(dbConnection) {
  // Verify the supplied Mongoose database connection.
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

  // Create the Express application.
  const app = express();

  // Environment configuration.
  const environment = envString("NODE_ENV", "development");
  const production = environment === "production";
  const port = envNumber("PORT", 3000);

  // General application configuration.
  const trustProxy = envBoolean("TRUST_PROXY", false);

  // Middleware configuration.
  const sessionEnabled = envBoolean("SESSION_ENABLED", true);
  const csrfEnabled = envBoolean("CSRF_ENABLED", true);
  const helmetEnabled = envBoolean("HELMET_ENABLED", true);
  const compressionEnabled = envBoolean("COMPRESSION_ENABLED", true);
  const rateLimitEnabled = envBoolean("RATE_LIMIT_ENABLED", true);
  const bodyParserEnabled = envBoolean("BODY_PARSER_ENABLED", true);
  const staticEnabled = envBoolean("STATIC_ENABLED", true);
  const tenantsEnabled = envBoolean("TENANTS_ENABLED", false);

  // Express-Handlebars configuration.
  const viewsDirectory = envString("VIEWS_DIRECTORY", "views");

  const viewExtension = envString(
    "VIEW_EXTENSION",
    "hbs"
  ).replace(/^\./, "");

  const viewCache = envBoolean("VIEW_CACHE", production);

  const handlebarsLayoutsEnabled = envBoolean(
    "HANDLEBARS_LAYOUTS_ENABLED",
    true
  );

  const handlebarsDefaultLayout = envString(
    "HANDLEBARS_DEFAULT_LAYOUT",
    "main"
  );

  const handlebarsLayoutsDirectory = envString(
    "HANDLEBARS_LAYOUTS_DIRECTORY",
    "views/layouts"
  );

  const handlebarsPartialsDirectory = envString(
    "HANDLEBARS_PARTIALS_DIRECTORY",
    "views/partials"
  );

  // Session configuration.
  const sessionSecret = envString("SESSION_SECRET", "", false);
  const sessionName = envString("SESSION_NAME", "app.sid");
  const sessionMaxAge = envNumber("SESSION_MAX_AGE", 86400000);
  const sessionCollection = envString("SESSION_COLLECTION", "sessions");
  const sessionSecure = envBoolean("SESSION_SECURE", production);
  const sessionSameSite = envString(
    "SESSION_SAME_SITE",
    "lax"
  ).toLowerCase();

  const sessionRolling = envBoolean("SESSION_ROLLING", false);

  // Rate-limit configuration.
  const rateLimitWindowMs = envNumber("RATE_LIMIT_WINDOW_MS", 900000);
  const rateLimitMax = envNumber("RATE_LIMIT_MAX", 100);

  // Request body configuration.
  const jsonLimit = envString("JSON_LIMIT", "1mb");
  const urlencodedLimit = envString("URLENCODED_LIMIT", "1mb");

  // Static file configuration.
  const staticDirectory = envString("STATIC_DIRECTORY", "public");
  const staticIndex = envString("STATIC_INDEX", "index.html");

  // Validate application configuration.
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be between 1 and 65535.");
  }

  // Validate Handlebars configuration.
  if (!viewsDirectory.trim()) {
    throw new Error("VIEWS_DIRECTORY cannot be empty.");
  }

  if (!/^[a-zA-Z0-9]+$/.test(viewExtension)) {
    throw new Error("VIEW_EXTENSION contains invalid characters.");
  }

  if (!handlebarsLayoutsDirectory.trim()) {
    throw new Error(
      "HANDLEBARS_LAYOUTS_DIRECTORY cannot be empty."
    );
  }

  if (!handlebarsPartialsDirectory.trim()) {
    throw new Error(
      "HANDLEBARS_PARTIALS_DIRECTORY cannot be empty."
    );
  }

  if (
    handlebarsLayoutsEnabled &&
    !handlebarsDefaultLayout.trim()
  ) {
    throw new Error(
      "HANDLEBARS_DEFAULT_LAYOUT cannot be empty when layouts are enabled."
    );
  }

  // Validate session configuration.
  if (sessionEnabled) {
    if (sessionSecret.length < 32) {
      throw new Error(
        "SESSION_SECRET must contain at least 32 characters."
      );
    }

    if (!sessionName.trim()) {
      throw new Error("SESSION_NAME cannot be empty.");
    }

    if (!sessionCollection.trim()) {
      throw new Error("SESSION_COLLECTION cannot be empty.");
    }

    if (!Number.isSafeInteger(sessionMaxAge) || sessionMaxAge <= 0) {
      throw new Error(
        "SESSION_MAX_AGE must be a positive integer."
      );
    }

    if (!["strict", "lax", "none"].includes(sessionSameSite)) {
      throw new Error(
        "SESSION_SAME_SITE must be strict, lax, or none."
      );
    }

    if (sessionSameSite === "none" && !sessionSecure) {
      throw new Error(
        "SESSION_SECURE must be true when SESSION_SAME_SITE is none."
      );
    }
  }

  if (csrfEnabled && !sessionEnabled) {
    throw new Error(
      "CSRF protection requires SESSION_ENABLED to be true."
    );
  }

  // Validate rate-limit configuration.
  if (
    rateLimitEnabled &&
    (!Number.isFinite(rateLimitWindowMs) || rateLimitWindowMs <= 0)
  ) {
    throw new Error(
      "RATE_LIMIT_WINDOW_MS must be a positive number."
    );
  }

  if (
    rateLimitEnabled &&
    (!Number.isSafeInteger(rateLimitMax) || rateLimitMax <= 0)
  ) {
    throw new Error(
      "RATE_LIMIT_MAX must be a positive integer."
    );
  }

  // Resolve application directories.
  const viewsPath = path.resolve(process.cwd(), viewsDirectory);

  const layoutsPath = path.resolve(
    process.cwd(),
    handlebarsLayoutsDirectory
  );

  const partialsPath = path.resolve(
    process.cwd(),
    handlebarsPartialsDirectory
  );

  // Express configuration.
  app.disable("x-powered-by");

  app.set("env", environment);
  app.set("trust proxy", trustProxy);

  // Application locals.
  app.locals.port = port;
  app.locals.environment = environment;
  app.locals.production = production;

  app.locals.sessionEnabled = sessionEnabled;
  app.locals.csrfEnabled = csrfEnabled;
  app.locals.tenantsEnabled = tenantsEnabled;

  // Expose the existing Mongoose connection.
  app.connection = dbConnection;
  app.locals.dbConnection = dbConnection;

  // Express-Handlebars integration.
  app.engine(
    viewExtension,
    engine({
      extname: `.${viewExtension}`,

      defaultLayout: handlebarsLayoutsEnabled
        ? handlebarsDefaultLayout
        : false,

      layoutsDir: layoutsPath,
      partialsDir: partialsPath,

      // Optional application-defined Handlebars helpers.
      helpers: createExpressApp.handlebarsHelpers || {},
    })
  );

  app.set("views", viewsPath);
  app.set("view engine", viewExtension);
  app.set("view cache", viewCache);

  // Expose view configuration to the application.
  app.locals.viewsDirectory = viewsPath;
  app.locals.viewExtension = viewExtension;
  app.locals.viewCache = viewCache;

  app.locals.handlebarsLayoutsEnabled = handlebarsLayoutsEnabled;
  app.locals.handlebarsDefaultLayout = handlebarsDefaultLayout;

  // Security headers.
  if (helmetEnabled) {
    app.use(helmet());
  }

  // Compression.
  if (compressionEnabled) {
    app.use(compression());
  }

  // Rate limiting.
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

  // Request body parsers.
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

  // Cookie parser.
  app.use(cookieParser());

  // MongoDB session store.
  if (sessionEnabled) {
    const sessionStore = MongoStore.create({
      clientPromise: Promise.resolve(dbConnection.getClient()),
      dbName: dbConnection.name || dbConnection.db.databaseName,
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

  // CSRF protection.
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

    // Make the CSRF token available to templates.
    app.use((req, res, next) => {
      res.locals.csrfToken = req.csrfToken();
      next();
    });
  }

  // Multi-tenant support.
  // Tenant resolution must happen before static files and routes.
  if (tenantsEnabled) {
    app.use(tenants(dbConnection));
  }

  // Static files.
  if (staticEnabled) {
    const directory = path.resolve(process.cwd(), staticDirectory);

    app.use(
      express.static(directory, {
        index: staticIndex,
        dotfiles: "deny",
        fallthrough: true,
      })
    );
  }

  // Application routes and middleware.
  if (typeof createExpressApp.configureRoutes === "function") {
    await createExpressApp.configureRoutes(app);
  }

  // 404 handler.
  app.use((req, res) => {
    res.status(404).send("Not Found");
  });

  // Central error handler.
  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    const errorStatus = Number(error.status || error.statusCode);

    const status =
      Number.isInteger(errorStatus) &&
      errorStatus >= 400 &&
      errorStatus <= 599
        ? errorStatus
        : 500;

    console.error(`${req.method} ${req.originalUrl}:`, error);

    let message = "Internal Server Error";

    if (status === 403) {
      message = "Forbidden";
    } else if (status < 500) {
      message = error.message || "Request Error";
    }

    res
      .status(status)
      .send(production && status >= 500 ? "Internal Server Error" : message);
  });

  return app;
}

// Optional application-defined Handlebars helpers.
// Example: createExpressApp.handlebarsHelpers = { ... };

createExpressApp.handlebarsHelpers = {};

module.exports = { createExpressApp };