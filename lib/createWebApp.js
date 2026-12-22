// createWebApp.js

"use strict";

const path = require("path");
const engine = require("./view");
const { createExpressApp } = require("./createExpressApp");
const { envString } = require("./utils");

/**
 * Normalizes and validates a controller base path.
 *
 * @param {object} controller
 * @returns {string}
 */
function getControllerPath(controller) {
  if (!controller || typeof controller.path !== "function") {
    throw new TypeError("Every controller must provide a path() method.");
  }

  let basePath = controller.path();

  if (typeof basePath !== "string" || !basePath.trim()) {
    throw new TypeError("Controller path() must return a non-empty string.");
  }

  basePath = basePath.trim();

  if (!basePath.startsWith("/")) {
    basePath = `/${basePath}`;
  }

  if (basePath.length > 1) {
    basePath = basePath.replace(/\/+$/, "");
  }

  return basePath;
}

/**
 * Registers controller routes.
 *
 * @param {object} app
 * @param {Array<object>} controllers
 */
function registerControllers(app, controllers) {
  for (const controller of controllers) {
    const basePath = getControllerPath(controller);

    // Register static routes before parameterized routes.
    if (typeof controller.index === "function") {
      app.get(basePath, controller.index);
    }

    if (typeof controller.new === "function") {
      app.get(`${basePath}/new`, controller.new);
    }

    if (typeof controller.create === "function") {
      app.post(basePath, controller.create);
    }

    if (typeof controller.edit === "function") {
      app.get(`${basePath}/:id/edit`, controller.edit);
    }

    if (typeof controller.show === "function") {
      app.get(`${basePath}/:id`, controller.show);
    }

    if (typeof controller.update === "function") {
      app.put(`${basePath}/:id`, controller.update);
    }

    if (typeof controller.destroy === "function") {
      app.delete(`${basePath}/:id`, controller.destroy);
    }
  }
}

/**
 * Validates application middleware.
 *
 * @param {Array<function>} middlewares
 */
function validateMiddlewares(middlewares) {
  if (!Array.isArray(middlewares)) {
    throw new TypeError("Middlewares must be supplied as an array.");
  }

  for (const middleware of middlewares) {
    if (typeof middleware !== "function") {
      throw new TypeError("Every middleware must be a function.");
    }
  }
}

/**
 * Validates application controllers.
 *
 * @param {Array<object>} controllers
 */
function validateControllers(controllers) {
  if (!Array.isArray(controllers)) {
    throw new TypeError("Controllers must be supplied as an array.");
  }

  for (const controller of controllers) {
    getControllerPath(controller);
  }
}

/**
 * Creates a web application.
 *
 * The database connection must already be connected.
 *
 * @param {object} dbConnection
 * @param {Array<function>} middlewares
 * @param {Array<object>} controllers
 * @returns {Promise<object>}
 */
async function createWebApp(dbConnection, middlewares = [], controllers = []) {
  // Verify the MongoDB connection.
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

  // Validate application components before initialization.
  validateMiddlewares(middlewares);
  validateControllers(controllers);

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
    // View engine.
    app.set("views", viewsDirectory);
    app.set("view engine", viewExtension);
    app.engine(viewExtension, engine);

    // Application locals.
    app.locals.dbConnection = dbConnection;
    app.locals.layoutsDirectory = layoutsDirectory;
    app.locals.partialsDirectory = partialsDirectory;

    // Make the database connection available to all application routes.
    app.use((req, res, next) => {
      req.dbConnection = dbConnection;
      next();
    });

    // Register application middleware.
    for (const middleware of middlewares) {
      app.use(middleware);
    }

    // Register controller routes.
    registerControllers(app, controllers);
  }

  return await createExpressApp(dbConnection, configureRoutes);
}

module.exports = { createWebApp };
