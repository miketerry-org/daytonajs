
"use strict";

const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");
const { convert } = require("html-to-text");

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const IMAP_HOST = "mail.gandi.net";
const IMAP_PORT = 993;
const IMAP_SECURE = true;

const IMAP_USER = "support@pimbuddy.com";
const IMAP_PASSWORD = "Thdfpb.2674";

// --------------------------------------------------
// Create IMAP client
// --------------------------------------------------

const client = new ImapFlow({
  host: IMAP_HOST,
  port: IMAP_PORT,
  secure: IMAP_SECURE,

  auth: {
    user: IMAP_USER,
    pass: IMAP_PASSWORD
  },

  logger: false
});

// --------------------------------------------------
// Retrieve unread messages
// --------------------------------------------------

async function getMessages() {
  let lock;
  let count = 0;

  // UIDs of successfully processed messages.
  const processedUIDs = [];

  try {
    // Open INBOX and acquire mailbox lock.
    lock = await client.getMailboxLock("INBOX");

    console.log("\nRetrieving unread INBOX messages...");
    console.log("Total messages:", client.mailbox.exists);
    console.log("----------------------------------------");

    // Search for unread messages.
    const unread = await client.search({
      seen: false
    }, {
      uid: true
    });

    console.log("Unread messages:", unread.length);

    if (unread.length === 0) {
      console.log("No unread messages found.");
      return;
    }

    // Fetch all unread messages.
    // fetchAll completes before any other IMAP command runs.
    const messages = await client.fetchAll(
      unread,
      {
        uid: true,
        envelope: true,
        internalDate: true,
        flags: true,
        source: true
      },
      {
        uid: true
      }
    );

    // Process messages.
    for (const message of messages) {
      try {
        // Parse MIME message.
        const parsed = await simpleParser(message.source);

        count++;

        console.log("\n========================================");
        console.log(`MESSAGE ${count}`);
        console.log("========================================");

        console.log("UID:", message.uid);
        console.log("Date:", message.internalDate);
        console.log("From:", parsed.from?.text || "");
        console.log("To:", parsed.to?.text || "");
        console.log("Subject:", parsed.subject || "(No subject)");
        console.log("Flags:", [...message.flags].join(", "));

        console.log("\n----------------------------------------");
        console.log("MESSAGE TEXT");
        console.log("----------------------------------------");

        // Prefer plain-text version.
        let text = parsed.text;

        // Convert HTML if no plain-text version exists.
        if (!text && parsed.html) {
          text = convert(parsed.html, {
            wordwrap: 100
          });
        }

        console.log(text || "(No readable message body)");

        console.log("\n========================================");

        // Remember successfully processed message.
        processedUIDs.push(message.uid);

      } catch (error) {
        console.error(
          `Error processing message UID ${message.uid}:`,
          error.message
        );
      }
    }

    // --------------------------------------------------
    // Mark successfully processed messages as read.
    // This happens AFTER fetchAll has completed.
    // --------------------------------------------------

    if (processedUIDs.length > 0) {
      console.log("\nMarking messages as read...");

      await client.messageFlagsAdd(
        processedUIDs,
        ["\\Seen"],
        {
          uid: true
        }
      );

      console.log("Messages marked as read:", processedUIDs.length);
    }

    console.log("\nFinished retrieving messages.");
    console.log("Messages processed:", count);

  } finally {
    // Always release mailbox lock.
    if (lock) {
      lock.release();
    }
  }
}

// --------------------------------------------------
// Main application
// --------------------------------------------------

async function main() {
  try {
    if (!IMAP_PASSWORD) {
      throw new Error("IMAP_PASSWORD environment variable is missing.");
    }

    console.log("Connecting to IMAP server...");
    console.log(`Server: ${IMAP_HOST}:${IMAP_PORT}`);
    console.log(`Username: ${IMAP_USER}`);

    await client.connect();

    console.log("\nIMAP connection successful!");

    // Retrieve mailbox status.
    const status = await client.status("INBOX", {
      messages: true,
      unseen: true
    });

    console.log("\nINBOX status:");
    console.log("Messages:", status.messages);
    console.log("Unread:", status.unseen);

    // Retrieve unread messages.
    await getMessages();

  } catch (error) {
    console.error("\nIMAP operation failed:");
    console.error(error.message);

    process.exitCode = 1;

  } finally {
    // Disconnect from IMAP server.
    try {
      if (client.usable) {
        await client.logout();
        console.log("\nDisconnected from IMAP server.");
      }
    } catch (error) {
      console.error("Error disconnecting:", error.message);
    }
  }
}

// --------------------------------------------------
// Start application
// --------------------------------------------------

main();
