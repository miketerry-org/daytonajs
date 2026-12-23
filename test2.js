const express = require("express");

function homeRoute(req, res, next) {
  res.send("working");
}

function createRoutes(app) {
  app.get("/", homeRoute);
}

async function createExpressApp(
  dbConnection = undefined,
  createRoutes = undefined
) {
  const app = express();
  console.log("c1");

  console.log("c9");

  if (typeof createRoutes === "function") {
    createRoutes(app);
  }

  return app;
}

async function createWebApp(dbConnection = null, createRoutes = null) {
  const app = await createExpressApp(dbConnection, createRoutes);
  return app;
}

async function runWebApp(createRoutes) {
  const app = await createWebApp(null, createRoutes);
  app.listen(3000, () => {
    console.log("server is listening");
  });
}

runWebApp(createRoutes);
