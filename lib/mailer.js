
"use strict";

const nodemailer = require("nodemailer");

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const SMTP_HOST = "mail.gandi.net";
const SMTP_PORT = 465;
const SMTP_SECURE = true;

const SMTP_USER = "support@pimbuddy.com";
const SMTP_PASSWORD = "Thdfpb.2674";

const FROM_EMAIL = "support@pimbuddy.com";
// const TO_EMAIL = "miketerry1030@gmail.com";
const TO_EMAIL = "support@pimbuddy.com";

const SUBJECT = "Gandi SMTP Test Message 2";

const MESSAGE = `
Hello,

This is a test message sent using Nodemailer
through Gandi's SMTP email service.

If you received this message, SMTP is working correctly.

Regards,
PimBuddy
`;

// --------------------------------------------------
// Create SMTP transporter
// --------------------------------------------------

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_SECURE,

  auth: {
    user: SMTP_USER,
    pass: SMTP_PASSWORD
  }
});

// --------------------------------------------------
// Send test message
// --------------------------------------------------

async function main() {
  try {
    console.log("Verifying SMTP connection...");

    await transporter.verify();

    console.log("SMTP connection successful.");
    console.log("Sending test message...");

    const result = await transporter.sendMail({
      from: FROM_EMAIL,
      to: TO_EMAIL,
      subject: SUBJECT,
      text: MESSAGE
    });

    console.log("Message sent successfully.");
    console.log("Message ID:", result.messageId);
    console.log("Accepted:", result.accepted);
    console.log("Rejected:", result.rejected);

  } catch (error) {
    console.error("Email delivery failed:");
    console.error(error.message);

    process.exitCode = 1;

  } finally {
    transporter.close();
  }
}

// --------------------------------------------------
// Start application
// --------------------------------------------------

main();
