// mailer.js:

"use strict";

const nodemailer = require("nodemailer");


const { cfgString, cfgNumber, cfgBoolean } = require("./lib/config");

// --------------------------------------------------
// Initialize transporter
// --------------------------------------------------

const transporter = nodemailer.createTransport({
  host: cfgString("SMTP_HOST"),

  port: cfgNumber("SMTP_PORT", 587),

  secure: cfgBoolean("SMTP_SECURE", false),

  auth: {
    user: cfgString("SMTP_USER"),
    pass: cfgString("SMTP_PASSWORD", null, false),
  },
});

// --------------------------------------------------
// Send email
// --------------------------------------------------

/**
 * Sends an email message.
 *
 * @param {object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.text
 * @param {string} options.html
 * @returns {Promise<object>}
 */
async function ({ to, subject, text, html }) {
  const message = {
    from: cfgString("SMTP_FROM"),

    to,
    subject,
    text,
    html,
  };

  return await transporter.sendMail(message);
}

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
  transporter,
  sendMail,
};
