const express = require("express");

function homeRoute(req, res, next) {
  res.send("working");
}

function createRoutes(app) {
  app.get("/", homeRoute);
}

function createExpressApp(dbConnection = undefined, createRoutes = undefined) {
  const app = express();
  console.log("c1");

  console.log("c9");

  if (typeof createRoutes === "function") {
    createRoutes(app);
  }

  return app;
}

function createWebApp(dbConnection = null, createRoutes = null) {
  const app = createExpressApp(dbConnection, createRoutes);
  return app;
}

function runWebApp(createRoutes) {
  const app = createWebApp(null, createRoutes);
  app.listen(3000, () => {
    console.log("server is listening");
  });
}

runWebApp(createRoutes);
