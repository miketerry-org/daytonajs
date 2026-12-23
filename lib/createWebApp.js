"use strict";

const path = require("path");
const engine = require("./view");
const { createExpressApp } = require("./createExpressApp");
const { envString } = require("./utils");

/**
 * Creates a web application.
 *
 * The database connection must already be connected.
 *
 * @param {object} dbConnection
 * @param {function} createRoutes
 * @returns {Promise<object>}
 */
async function createWebApp(dbConnection, createRoutes) {
  // Validate the database connection.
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

  // Validate the route definition callback.
  if (typeof createRoutes !== "function") {
    throw new TypeError("createRoutes must be a function.");
  }

  // View configuration.
  const viewsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_VIEWS_DIRECTORY", "views")
  );

  const layoutsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_LAYOUTS_DIRECTORY", "views/layouts")
  );

  const partialsDirectory = path.resolve(
    process.cwd(),
    envString("MVC_PARTIALS_DIRECTORY", "views/partials")
  );

  const viewExtension = envString("MVC_VIEW_EXTENSION", "js")
    .trim()
    .replace(/^\./, "");

  if (!/^[a-zA-Z0-9_-]+$/.test(viewExtension)) {
    throw new Error("MVC_VIEW_EXTENSION contains an invalid extension.");
  }

  if (typeof engine !== "function") {
    throw new TypeError("The configured view engine must be a function.");
  }

  // Configure the Express application.
  async function configureRoutes(app) {
    // Configure the view engine.
    app.set("views", viewsDirectory);
    app.set("view engine", viewExtension);
    app.engine(viewExtension, engine);

    // Application locals.
    app.locals.dbConnection = dbConnection;
    app.locals.layoutsDirectory = layoutsDirectory;
    app.locals.partialsDirectory = partialsDirectory;

    // Make the database connection available to application routes.
    app.use((req, res, next) => {
      req.dbConnection = dbConnection;
      next();
    });

    // Allow the developer to define middleware and routes.
    await createRoutes(app);
  }

  return createExpressApp(dbConnection, configureRoutes);
}

module.exports = { createWebApp };
