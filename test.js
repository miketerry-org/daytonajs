// test.js:

"use strict";

const { main } = require("./index");

async function defineRoutes(app) {
  app.get("/", (req, res) => {
    res.send("home page");
  });
}

main(defineRoutes);
