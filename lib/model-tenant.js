// model-tenant.js:

"use strict";

const mongoose = require("mongoose");
const { cfgString } = require("./cfgValues");

/*
 * Domain validation.
 *
 * Accepts lowercase DNS hostnames, including local development
 * domains such as example.test.
 */
function isValidDomain(domain) {
  if (typeof domain !== "string" || domain.length > 253) {
    return false;
  }

  const labels = domain.split(".");

  return (
    labels.length >= 2 &&
    labels.every(
      (label) =>
        label.length >= 1 &&
        label.length <= 63 &&
        /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
    )
  );
}

/*
 * Tenant schema.
 */
const TenantSchema = new mongoose.Schema(
  {
    /*
     * Six-digit unique tenant identifier.
     */
    tenant_id: {
      type: String,
      required: true,
      immutable: true,
      match: /^\d{6}$/,
    },

    /*
     * Coach or business name.
     */
    business_name: {
      type: String,
      required: true,
      trim: true,
    },

    /*
     * Tenant account status.
     */
    status: {
      type: String,
      required: true,
      default: "active",
      enum: ["active", "inactive", "suspended", "pending"],
    },

    /*
     * Platform subdomain and verified custom domains.
     */
    domains: {
      type: [String],
      required: true,

      default: function () {
        const baseDomain = cfgString("MVC_TENANT_BASE_DOMAIN")
          .trim()
          .toLowerCase();

        if (!baseDomain) {
          throw new Error("MVC_TENANT_BASE_DOMAIN must be configured.");
        }

        if (!isValidDomain(baseDomain)) {
          throw new Error("MVC_TENANT_BASE_DOMAIN must be a valid hostname.");
        }

        return [`${this.tenant_id}.${baseDomain}`];
      },

      validate: {
        validator: function (domains) {
          return (
            Array.isArray(domains) &&
            domains.length > 0 &&
            domains.every(isValidDomain) &&
            new Set(domains).size === domains.length
          );
        },

        message:
          "Tenant domains must contain unique, valid, lowercase hostnames.",
      },
    },
  },
  {
    collection: "tenants",
    versionKey: false,

    /*
     * Automatically manage creation and modification dates.
     */
    timestamps: {
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  }
);

/*
 * Indexes.
 */

// Unique six-digit tenant identifier.
TenantSchema.index({ tenant_id: 1 }, { unique: true });

// Prevent a domain from belonging to multiple tenants.
TenantSchema.index({ domains: 1 }, { unique: true });

/*
 * Export TenantModel.
 */
const TenantModel =
  mongoose.models.TenantModel ||
  mongoose.model("TenantModel", TenantSchema, "tenants");

module.exports = { TenantModel };
