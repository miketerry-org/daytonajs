// schema.js:

"use strict";

/**
 * schema.js
 *
 * Schema definition and object validation.
 *
 * CommonJS module.
 * No external dependencies.
 */

const hasOwn = (object, property) =>
  Object.prototype.hasOwnProperty.call(object, property);

const SUPPORTED_TYPES = [
  "string",
  "integer",
  "number",
  "boolean",
  "date",
  "dateString",
  "email",
  "url",
  "password",
  "confirm",
  "regex",
  "array",
  "object",
  "enum",
  "any",
];

function isPlainObject(value) {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
}

function cloneValue(value) {
  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (Array.isArray(value)) {
    return value.map(cloneValue);
  }

  if (isPlainObject(value)) {
    const result = {};

    for (const key of Object.keys(value)) {
      result[key] = cloneValue(value[key]);
    }

    return result;
  }

  return value;
}

function fieldError(field, message, code = "invalid") {
  return { field, message, code };
}

function countMatches(value, expression) {
  return (value.match(expression) || []).length;
}

function capitalize(value) {
  if (!value.length) return value;

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function titleCase(value) {
  return value.replace(/\b\p{L}/gu, (character) => character.toUpperCase());
}

function isValidDateString(value) {
  if (typeof value !== "string") {
    return false;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`);

    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  }

  const pattern =
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

  return pattern.test(value) && !Number.isNaN(Date.parse(value));
}

function regexMatches(pattern, value) {
  pattern.lastIndex = 0;

  const result = pattern.test(value);

  pattern.lastIndex = 0;

  return result;
}

function coerceValue(value, type) {
  if (typeof value === "string") {
    const trimmed = value.trim();

    switch (type) {
      case "integer":
        if (/^-?\d+$/.test(trimmed)) {
          return Number(trimmed);
        }
        break;

      case "number":
        if (trimmed !== "" && Number.isFinite(Number(trimmed))) {
          return Number(trimmed);
        }
        break;

      case "boolean":
        if (trimmed === "true" || trimmed === "1") {
          return true;
        }

        if (trimmed === "false" || trimmed === "0") {
          return false;
        }
        break;

      case "date":
        if (isValidDateString(trimmed)) {
          return new Date(trimmed);
        }
        break;

      default:
        break;
    }
  }

  if (
    type === "string" &&
    (typeof value === "number" || typeof value === "boolean")
  ) {
    return String(value);
  }

  if (type === "integer" && typeof value === "number") {
    return value;
  }

  if (type === "number" && typeof value === "number") {
    return value;
  }

  if (type === "boolean" && (value === 0 || value === 1)) {
    return Boolean(value);
  }

  return value;
}

function validateType(value, definition, field, errors) {
  const type = definition.type || "any";

  let valid = true;

  function error(message, code) {
    errors.push(fieldError(field, message, code));
    valid = false;
  }

  switch (type) {
    case "any":
      break;

    case "string":
    case "email":
    case "url":
      if (typeof value !== "string") {
        error("Must be a string.", "type");
        break;
      }

      if (type === "email") {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!regexMatches(emailPattern, value)) {
          error("Must be a valid email address.", "email");
        }
      }

      if (type === "url") {
        try {
          const url = new URL(value);

          if (!["http:", "https:"].includes(url.protocol)) {
            error("Must be a valid HTTP or HTTPS URL.", "url");
          }
        } catch {
          error("Must be a valid URL.", "url");
        }
      }
      break;

    case "integer":
      if (!Number.isInteger(value)) {
        error("Must be an integer.", "type");
      }
      break;

    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        error("Must be a valid number.", "type");
      }
      break;

    case "boolean":
      if (typeof value !== "boolean") {
        error("Must be true or false.", "type");
      }
      break;

    case "date":
      if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
        error("Must be a valid date.", "type");
      }
      break;

    case "dateString":
      if (!isValidDateString(value)) {
        error("Must be a valid ISO date string.", "date");
      }
      break;

    case "password":
      if (typeof value !== "string") {
        error("Password must be a string.", "type");
        break;
      }

      if (
        definition.minLength !== undefined &&
        Array.from(value).length < definition.minLength
      ) {
        error(
          `Password must contain at least ${definition.minLength} characters.`,
          "minLength"
        );
      }

      if (
        definition.maxLength !== undefined &&
        Array.from(value).length > definition.maxLength
      ) {
        error(
          `Password cannot contain more than ${definition.maxLength} characters.`,
          "maxLength"
        );
      }

      if (
        definition.minUpper !== undefined &&
        countMatches(value, /\p{Lu}/gu) < definition.minUpper
      ) {
        error(
          `Password must contain at least ${definition.minUpper} uppercase character(s).`,
          "minUpper"
        );
      }

      if (
        definition.minLower !== undefined &&
        countMatches(value, /\p{Ll}/gu) < definition.minLower
      ) {
        error(
          `Password must contain at least ${definition.minLower} lowercase character(s).`,
          "minLower"
        );
      }

      if (
        definition.minDigits !== undefined &&
        countMatches(value, /\p{N}/gu) < definition.minDigits
      ) {
        error(
          `Password must contain at least ${definition.minDigits} digit(s).`,
          "minDigits"
        );
      }

      if (
        definition.minSymbols !== undefined &&
        countMatches(value, /[^\p{L}\p{N}\s]/gu) < definition.minSymbols
      ) {
        error(
          `Password must contain at least ${definition.minSymbols} symbol(s).`,
          "minSymbols"
        );
      }
      break;

    case "confirm":
      if (typeof value !== "string") {
        error("Confirmation must be a string.", "type");
      }
      break;

    case "regex":
      if (typeof value !== "string") {
        error("Must be a string.", "type");
        break;
      }

      if (!regexMatches(definition.pattern, value)) {
        error(definition.message || "Value has an invalid format.", "regex");
      }
      break;

    case "enum":
      if (!definition.values.includes(value)) {
        error("Value is not an allowed option.", "enum");
      }
      break;

    case "array":
      if (!Array.isArray(value)) {
        error("Must be an array.", "type");
      }
      break;

    case "object":
      if (!isPlainObject(value)) {
        error("Must be an object.", "type");
      }
      break;

    default:
      throw new TypeError(`Unsupported schema type "${type}" on "${field}".`);
  }

  if (!valid) return;

  if (typeof value === "number") {
    if (definition.min !== undefined && value < definition.min) {
      error(`Must be at least ${definition.min}.`, "min");
    }

    if (definition.max !== undefined && value > definition.max) {
      error(`Cannot exceed ${definition.max}.`, "max");
    }
  }

  if (typeof value === "string" && type !== "password") {
    if (
      definition.minLength !== undefined &&
      Array.from(value).length < definition.minLength
    ) {
      error(
        `Must contain at least ${definition.minLength} characters.`,
        "minLength"
      );
    }

    if (
      definition.maxLength !== undefined &&
      Array.from(value).length > definition.maxLength
    ) {
      error(
        `Cannot contain more than ${definition.maxLength} characters.`,
        "maxLength"
      );
    }

    if (definition.pattern !== undefined && type !== "regex") {
      if (!regexMatches(definition.pattern, value)) {
        error(definition.message || "Invalid format.", "pattern");
      }
    }
  }

  if (Array.isArray(value)) {
    if (
      definition.minItems !== undefined &&
      value.length < definition.minItems
    ) {
      error(`Must contain at least ${definition.minItems} items.`, "minItems");
    }

    if (
      definition.maxItems !== undefined &&
      value.length > definition.maxItems
    ) {
      error(
        `Cannot contain more than ${definition.maxItems} items.`,
        "maxItems"
      );
    }
  }
}

class Schema {
  constructor(definition, options = {}) {
    if (!isPlainObject(definition)) {
      throw new TypeError("Schema definition must be a plain object.");
    }

    this.definition = definition;

    this.options = {
      coerce: true,
      stripUnknown: true,
      ...options,
    };

    this._validateDefinition(definition);
  }

  _validateDefinition(definition) {
    for (const [field, rule] of Object.entries(definition)) {
      if (!isPlainObject(rule)) {
        throw new TypeError(`Definition for "${field}" must be an object.`);
      }

      const type = rule.type || "any";

      if (!SUPPORTED_TYPES.includes(type)) {
        throw new TypeError(`Unsupported type "${type}" on "${field}".`);
      }

      for (const option of [
        "minLength",
        "maxLength",
        "minUpper",
        "minLower",
        "minDigits",
        "minSymbols",
        "minItems",
        "maxItems",
      ]) {
        if (
          rule[option] !== undefined &&
          (!Number.isInteger(rule[option]) || rule[option] < 0)
        ) {
          throw new TypeError(
            `${option} for "${field}" must be a non-negative integer.`
          );
        }
      }

      if (
        rule.minLength !== undefined &&
        rule.maxLength !== undefined &&
        rule.minLength > rule.maxLength
      ) {
        throw new TypeError(`minLength cannot exceed maxLength on "${field}".`);
      }

      if (
        rule.min !== undefined &&
        rule.max !== undefined &&
        rule.min > rule.max
      ) {
        throw new TypeError(`min cannot exceed max on "${field}".`);
      }

      if (type === "regex" || rule.pattern !== undefined) {
        if (!(rule.pattern instanceof RegExp)) {
          throw new TypeError(`Pattern for "${field}" must be a RegExp.`);
        }
      }

      if (type === "enum" && !Array.isArray(rule.values)) {
        throw new TypeError(`Enum field "${field}" requires a values array.`);
      }

      if (
        type === "confirm" &&
        (typeof rule.field !== "string" || !rule.field.length)
      ) {
        throw new TypeError(
          `Confirm field "${field}" requires a field property.`
        );
      }

      if (type === "object" && rule.schema !== undefined) {
        if (!isPlainObject(rule.schema)) {
          throw new TypeError(
            `Nested schema for "${field}" must be an object.`
          );
        }

        this._validateDefinition(rule.schema);
      }

      if (type === "array" && rule.of !== undefined) {
        if (typeof rule.of === "string") {
          if (!SUPPORTED_TYPES.includes(rule.of)) {
            throw new TypeError(`Unsupported array item type "${rule.of}".`);
          }
        } else if (isPlainObject(rule.of)) {
          this._validateDefinition({ item: rule.of });
        } else {
          throw new TypeError(`Invalid array item definition for "${field}".`);
        }
      }
    }
  }

  _transform(value, definition, field, errors) {
    if (typeof value !== "string") return value;

    if (definition.trim) value = value.trim();

    if (definition.lowercase) value = value.toLowerCase();

    if (definition.uppercase) value = value.toUpperCase();

    if (definition.capitalize) value = capitalize(value);

    if (definition.titleCase) value = titleCase(value);

    if (typeof definition.transform === "function") {
      try {
        value = definition.transform(value);
      } catch {
        errors.push(
          fieldError(field, "Custom transformation failed.", "transform")
        );
      }
    }

    return value;
  }

  _validateField(value, definition, field, errors) {
    const type = definition.type || "any";

    if (type !== "password" && type !== "confirm") {
      value = this._transform(value, definition, field, errors);
    }

    if (
      this.options.coerce &&
      type !== "password" &&
      type !== "confirm" &&
      type !== "regex"
    ) {
      value = coerceValue(value, type);
    }

    if (
      definition.required &&
      (value === undefined ||
        value === null ||
        (typeof value === "string" && value.trim() === ""))
    ) {
      errors.push(fieldError(field, "This field is required.", "required"));

      return {
        include: value !== undefined,
        value,
      };
    }

    if (value === undefined) {
      return { include: false, value };
    }

    if (value === null) {
      if (definition.nullable) {
        return { include: true, value: null };
      }

      errors.push(fieldError(field, "Cannot be null.", "nullable"));

      return { include: true, value: null };
    }

    validateType(value, definition, field, errors);

    if (type === "object" && isPlainObject(value) && definition.schema) {
      const nested = this._validateObject(value, definition.schema, field);

      errors.push(...nested.errors);
      value = nested.data;
    }

    if (type === "array" && Array.isArray(value) && definition.of) {
      value = value.map((item, index) => {
        const itemField = `${field}[${index}]`;

        const itemDefinition =
          typeof definition.of === "string"
            ? { type: definition.of }
            : definition.of;

        const result = this._validateField(
          item,
          itemDefinition,
          itemField,
          errors
        );

        return result.value;
      });
    }

    if (typeof definition.validate === "function") {
      try {
        const result = definition.validate(value);

        if (result === false) {
          errors.push(fieldError(field, "Invalid value.", "custom"));
        } else if (typeof result === "string" && result.length) {
          errors.push(fieldError(field, result, "custom"));
        } else if (Array.isArray(result)) {
          for (const message of result) {
            if (typeof message === "string") {
              errors.push(fieldError(field, message, "custom"));
            }
          }
        }
      } catch {
        errors.push(fieldError(field, "Custom validation failed.", "custom"));
      }
    }

    return { include: true, value };
  }

  _validateObject(input, definition, prefix = "") {
    const data = {};
    const errors = [];

    // First pass: validate individual properties.
    for (const [field, rule] of Object.entries(definition)) {
      const path = prefix ? `${prefix}.${field}` : field;

      const exists = hasOwn(input, field);

      let value = exists ? input[field] : undefined;

      if (!exists && hasOwn(rule, "default")) {
        value =
          typeof rule.default === "function"
            ? rule.default()
            : cloneValue(rule.default);
      }

      const result = this._validateField(value, rule, path, errors);

      if (result.include) {
        data[field] = result.value;
      }
    }

    if (!this.options.stripUnknown) {
      for (const [field, value] of Object.entries(input)) {
        if (!hasOwn(definition, field)) {
          data[field] = cloneValue(value);
        }
      }
    }

    // Second pass: cross-property confirmation checks.
    for (const [field, rule] of Object.entries(definition)) {
      if (rule.type !== "confirm") continue;

      const otherField = rule.field;

      if (
        !hasOwn(data, field) ||
        !hasOwn(data, otherField) ||
        data[field] === null ||
        data[otherField] === null
      ) {
        continue;
      }

      if (data[field] !== data[otherField]) {
        const path = prefix ? `${prefix}.${field}` : field;

        errors.push(
          fieldError(path, rule.message || "Values do not match.", "confirm")
        );
      }
    }

    return { data, errors };
  }

  validate(input) {
    if (!isPlainObject(input)) {
      return {
        ok: false,
        data: {},
        errors: [
          fieldError("", "Input must be a plain JavaScript object.", "object"),
        ],
      };
    }

    const result = this._validateObject(input, this.definition);

    return {
      ok: result.errors.length === 0,
      data: result.data,
      errors: result.errors,
    };
  }
}

function createSchema(definition, options = {}) {
  return new Schema(definition, options);
}

module.exports = {
  Schema,
  createSchema,
};
