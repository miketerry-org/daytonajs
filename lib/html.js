
// html
"use strict";

// ============================================================
// Internal state
// ============================================================

let _buffer = "";
let _indent = "";

// ============================================================
// HTML definitions
// ============================================================

const BOOLEAN_ATTRIBUTES = new Set([
  "allowfullscreen",
  "async",
  "autofocus",
  "autoplay",
  "checked",
  "controls",
  "default",
  "defer",
  "disabled",
  "disablepictureinpicture",
  "disableremoteplayback",
  "formnovalidate",
  "hidden",
  "inert",
  "ismap",
  "itemscope",
  "loop",
  "multiple",
  "muted",
  "nomodule",
  "novalidate",
  "open",
  "playsinline",
  "readonly",
  "required",
  "reversed",
  "selected",
]);

const VOID_ELEMENTS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

// ============================================================
// Buffer functions
// ============================================================

function buffer() {
  const text = _buffer;
  _buffer = "";
  return text;
}

function indent() {
  _indent += "  ";
}

function unindent() {
  if (_indent.length >= 2) {
    _indent = _indent.slice(0, -2);
  }
}

function concat(text = "") {
  _buffer += String(text);
}

function lineOut(text = "") {
  concat(_indent + text + "\n");
}

function blankLine() {
  concat("\n");
}

// ============================================================
// HTML escaping
// ============================================================

function escapeHtml(value = "") {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function htmlText(value = "") {
  lineOut(escapeHtml(value));
}

// Writes trusted HTML without escaping.
// Never use this with untrusted user input.

function raw(value = "") {
  lineOut(value);
}

// ============================================================
// Attribute handling
// ============================================================

function attributesToText(attributes = {}) {
  let text = "";

  for (const [name, value] of Object.entries(attributes)) {

    if (value === null || value === undefined) {
      continue;
    }

    // Validate attribute names.
    if (!/^[a-zA-Z_:][a-zA-Z0-9_.:-]*$/.test(name)) {
      throw new TypeError(`Invalid HTML attribute: ${name}`);
    }

    // Disallow inline JavaScript event handlers.
    if (/^on/i.test(name)) {
      throw new TypeError(
        `Inline event handlers are not supported: ${name}`
      );
    }

    const attributeName = name.toLowerCase();

    // HTML boolean attributes.
    if (BOOLEAN_ATTRIBUTES.has(attributeName)) {
      if (value !== false) {
        text += ` ${name}`;
      }

      continue;
    }

    // Preserve false for ARIA and data attributes.
    text += ` ${name}="${escapeHtml(value)}"`;
  }

  return text;
}

// ============================================================
// Core tag functions
// ============================================================

function validateTagName(name) {
  if (!/^[a-zA-Z][a-zA-Z0-9._:-]*$/.test(name)) {
    throw new TypeError(`Invalid HTML tag name: ${name}`);
  }
}

function tagOpen(name = "", attributes = {}) {
  validateTagName(name);

  lineOut(`<${name}${attributesToText(attributes)}>`);
}

function tagClose(name = "") {
  validateTagName(name);

  lineOut(`</${name}>`);
}

function tagSelfClose(name = "", attributes = {}) {
  validateTagName(name);

  if (!VOID_ELEMENTS.has(name.toLowerCase())) {
    throw new TypeError(`${name} is not an HTML void element.`);
  }

  lineOut(`<${name}${attributesToText(attributes)}>`);
}

function tag(name = "", attributes = {}, data = {}, code = null) {

  // Allow tag(attributes, callback).
  if (typeof data === "function" && code === null) {
    code = data;
    data = {};
  }

  if (VOID_ELEMENTS.has(name.toLowerCase())) {
    throw new TypeError(`${name} cannot contain child content.`);
  }

  tagOpen(name, attributes);

  indent();
  run(data, code);
  unindent();

  tagClose(name);
}

function run(data = {}, code = null) {
  if (typeof code === "function") {
    code(data);
  }
}

// ============================================================
// Element factory functions
// ============================================================

// Creates an element accepting child content or a callback.

function containerTag(name) {
  return function(attributes = {}, data = {}, callback = null) {
    tag(name, attributes, data, callback);
  };
}

// Creates an element accepting escaped text content.

function textTag(name) {
  return function(attributes = {}, text = "") {

    lineOut(
      `<${name}${attributesToText(attributes)}>${escapeHtml(text)}</${name}>`
    );
  };
}

// Creates an HTML void element.

function voidTag(name) {
  return function(attributes = {}) {
    tagSelfClose(name, attributes);
  };
}

// ============================================================
// Generic HTML elements
// ============================================================

const elements = {};

// Elements containing child elements or content.

const CONTAINER_ELEMENTS = [

  // Document structure
  "html",
  "head",
  "body",

  // Semantic elements
  "address",
  "article",
  "aside",
  "blockquote",
  "footer",
  "header",
  "main",
  "nav",
  "section",
  "search",

  // Grouping elements
  "div",
  "figure",
  "figcaption",
  "hgroup",
  "menu",

  // Text elements
  "code",
  "del",
  "details",
  "em",
  "i",
  "ins",
  "kbd",
  "mark",
  "pre",
  "s",
  "small",
  "span",
  "strong",
  "sub",
  "summary",
  "sup",
  "time",
  "u",

  // Ruby annotations
  "ruby",
  "rb",
  "rtc",

  // Lists
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",

  // Forms
  "form",
  "fieldset",
  "select",
  "optgroup",
  "datalist",

  // Tables
  "table",
  "colgroup",
  "thead",
  "tbody",
  "tfoot",
  "tr",

  // Embedded content
  "iframe",
  "object",
  "audio",
  "video",
  "canvas",
  "picture",
  "map",

  // Scripting and templates
  "script",
  "style",
  "noscript",
  "template",
  "slot",

  // Interactive elements
  "dialog",

  // SVG and MathML
  "svg",
  "math",
];

// Register container elements.

for (const name of CONTAINER_ELEMENTS) {
  elements[name] = containerTag(name);
}

// Elements containing text.

const TEXT_ELEMENTS = [
  "abbr",
  "b",
  "bdi",
  "bdo",
  "cite",
  "data",
  "dfn",
  "q",
  "rp",
  "rt",
  "samp",
  "var",
];

// Register text elements.

for (const name of TEXT_ELEMENTS) {
  elements[name] = textTag(name);
}

// Void elements.

const VOID_ELEMENT_FUNCTIONS = [
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
];

// Register void elements.

for (const name of VOID_ELEMENT_FUNCTIONS) {
  elements[name] = voidTag(name);
}

// ============================================================
// Document elements
// ============================================================

function docType() {
  lineOut("<!doctype html>");
}

function title(text = "") {
  textTag("title")({}, text);
}

// ============================================================
// Heading elements
// ============================================================

function heading(level = 1, text = "", attributes = {}) {

  if (!Number.isInteger(level) || level < 1 || level > 6) {
    throw new RangeError(
      "Heading level must be between 1 and 6."
    );
  }

  textTag(`h${level}`)(attributes, text);
}

function h1(attributes = {}, text = "") {
  heading(1, text, attributes);
}

function h2(attributes = {}, text = "") {
  heading(2, text, attributes);
}

function h3(attributes = {}, text = "") {
  heading(3, text, attributes);
}

function h4(attributes = {}, text = "") {
  heading(4, text, attributes);
}

function h5(attributes = {}, text = "") {
  heading(5, text, attributes);
}

function h6(attributes = {}, text = "") {
  heading(6, text, attributes);
}

// ============================================================
// Links and paragraphs
// ============================================================

function a(attributes = {}, text = "") {
  textTag("a")(attributes, text);
}

function p(attributes = {}, text = "") {
  textTag("p")(attributes, text);
}

// ============================================================
// Navigation
// ============================================================

function navBar(attributes = {}, data = {}, callback = null) {

  elements.nav(attributes, {}, () => {
    elements.ul({}, data, callback);
  });
}

function navLink(attributes = {}, href = "", text = "") {

  lineOut(
    `<li${attributesToText(attributes)}><a href="${escapeHtml(href)}">${escapeHtml(text)}</a></li>`
  );
}

// ============================================================
// Form elements
// ============================================================

function legend(attributes = {}, text = "") {
  textTag("legend")(attributes, text);
}

function label(attributes = {}, text = "") {
  textTag("label")(attributes, text);
}

function input(attributes = {}) {
  tagSelfClose("input", attributes);
}

function textarea(attributes = {}, text = "") {

  tag("textarea", attributes, {}, () => {
    raw(escapeHtml(text));
  });
}

function option(attributes = {}, text = "") {
  textTag("option")(attributes, text);
}

function output(attributes = {}, text = "") {
  textTag("output")(attributes, text);
}

function button(attributes = {}, text = "") {
  textTag("button")(attributes, text);
}

function buttonCancel(href = "/") {

  elements.form(
    { action: href, method: "get" },
    {},
    () => {
      button({ type: "submit" }, "Cancel");
    }
  );
}

function buttonSubmit(text = "Submit") {
  button({ type: "submit" }, text);
}

// ============================================================
// Table elements
// ============================================================

// All table elements are explicitly registered here.
// This ensures every table function is available globally.

const tableElements = {

  table: containerTag("table"),

  caption: textTag("caption"),

  colgroup: containerTag("colgroup"),

  col: voidTag("col"),

  thead: containerTag("thead"),

  tbody: containerTag("tbody"),

  tfoot: containerTag("tfoot"),

  tr: containerTag("tr"),

  th: textTag("th"),

  td: textTag("td"),
};

// ============================================================
// Media elements
// ============================================================

function img(attributes = {}, src = null, altText = null) {

  const attrs = { ...attributes };

  if (src !== null) {
    attrs.src = src;
  }

  if (altText !== null) {
    attrs.alt = altText;
  }

  tagSelfClose("img", attrs);
}

function progress(attributes = {}, text = "") {
  textTag("progress")(attributes, text);
}

function meter(attributes = {}, text = "") {
  textTag("meter")(attributes, text);
}

// ============================================================
// Miscellaneous helpers
// ============================================================

function comment(text = "") {

  const value = String(text)
    .replace(/--/g, "- -")
    .replace(/-$/, "- ");

  lineOut(`<!-- ${value} -->`);
}

function copyright(attributes = {}, data = {}) {

  const stopYear = new Date().getFullYear();
  const startYear = Number(data.startYear) || stopYear;

  const years = startYear < stopYear
    ? `${startYear}-${stopYear}`
    : `${stopYear}`;

  p(
    attributes,
    `Copyright © ${years}, All Rights Reserved`
  );
}

// ============================================================
// Rendering
// ============================================================

function render(data = {}, code = null) {

  _buffer = "";
  _indent = "";

  try {

    run(data, code);

    return _buffer;

  } finally {

    _buffer = "";
    _indent = "";
  }
}

// ============================================================
// Global functions
// ============================================================

// Register generic HTML elements.

Object.assign(globalThis, elements);

// Register all table elements explicitly.

Object.assign(globalThis, tableElements);

// Register specialized functions and helpers.

Object.assign(globalThis, {

  // Buffer functions
  buffer,
  indent,
  unindent,
  concat,
  lineOut,
  blankLine,

  // HTML escaping
  escapeHtml,
  htmlText,
  raw,

  // Core tag functions
  tag,
  tagOpen,
  tagClose,
  tagSelfClose,
  run,

  // Document
  docType,
  doctype: docType,
  title,

  // Headings
  heading,
  h1,
  h2,
  h3,
  h4,
  h5,
  h6,

  // Links and paragraphs
  a,
  p,

  // Navigation
  navBar,
  navLink,

  // Forms
  legend,
  label,
  input,
  textarea,
  option,
  output,
  button,
  buttonCancel,
  buttonSubmit,

  // Tables
  table: tableElements.table,
  caption: tableElements.caption,
  colgroup: tableElements.colgroup,
  col: tableElements.col,
  thead: tableElements.thead,
  tbody: tableElements.tbody,
  tfoot: tableElements.tfoot,
  tr: tableElements.tr,
  th: tableElements.th,
  td: tableElements.td,

  // Media
  img,
  progress,
  meter,

  // Miscellaneous
  comment,
  copyright,
});

// ============================================================
// Module exports
// ============================================================

module.exports = {
  render,
};
