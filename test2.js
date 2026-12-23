const express = require("express");

function homeRoute(req, res, next) {
  res.send("working");
}

function createRoutes(app) {
  app.get("/", homeRoute);
}

function createExpressApp(dbConnection = undefined, createRoutes = undefined) {
  const app = express();
  if (typeof createRoutes === "function") {
    createRoutes(app);
  }
  return app;
}

const app = createExpressApp(null, createRoutes);

app.listen(3000, () => {
  console.log("working");
});
