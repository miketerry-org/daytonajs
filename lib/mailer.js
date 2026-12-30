// mailer.js:

"use strict";

const nodemailer = require("nodemailer");
const { cfgString, cfgNumber, cfgBoolean } = require("./lib/cfgValues");

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const smtpHost = cfgString("SMTP_HOST");
const smtpPort = cfgNumber("SMTP_PORT", 587);
const smtpSecure = cfgBoolean("SMTP_SECURE", false);

const smtpUsername = cfgString("SMTP_USERNAME", null, false);
const smtpPassword = cfgString("SMTP_PASSWORD", null, false);

const smtpFrom = cfgString("SMTP_FROM");

// --------------------------------------------------
// Initialize transporter
// --------------------------------------------------

const transportOptions = {
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
};

if (smtpUsername && smtpPassword) {
  transportOptions.auth = {
    user: smtpUsername,
    pass: smtpPassword,
  };
}

const transporter = nodemailer.createTransport(transportOptions);

// --------------------------------------------------
// Verify transporter
// --------------------------------------------------

/**
 * Verifies the SMTP connection and authentication.
 *
 * @returns {Promise<boolean>}
 */
async function verifyMailer() {
  return transporter.verify();
}

// --------------------------------------------------
// Send email
// --------------------------------------------------

/**
 * Sends an email message.
 *
 * @param {object} options
 * @param {string|string[]} options.to
 * @param {string|string[]} [options.cc]
 * @param {string|string[]} [options.bcc]
 * @param {string} options.subject
 * @param {string} [options.text]
 * @param {string} [options.html]
 * @param {string} [options.replyTo]
 * @param {Array<object>} [options.attachments]
 * @returns {Promise<object>}
 */
async function sendMail({
  to,
  cc,
  bcc,
  subject,
  text,
  html,
  replyTo,
  attachments,
}) {
  if (!smtpFrom) {
    throw new Error("SMTP_FROM is not configured.");
  }

  if (!to) {
    throw new Error("Email recipient (to) is required.");
  }

  if (!subject) {
    throw new Error("Email subject is required.");
  }

  if (!text && !html) {
    throw new Error("Email message must contain text or HTML.");
  }

  const message = {
    from: smtpFrom,
    to,
    subject,
    text,
    html,
    cc,
    bcc,
    replyTo,
    attachments,
  };

  return transporter.sendMail(message);
}

// --------------------------------------------------
// Exports
// --------------------------------------------------

module.exports = {
  transporter,
  verifyMailer,
  sendMail,
};
