// render.js:

"use strict";

function render(req, res, template, data = {}) {
  if (req.get("HX-Request") === "true") {
    res.render(template, { ...data, layout: false });
  } else {
    res.render(template, data);
  }
}

module.exports = { render };
