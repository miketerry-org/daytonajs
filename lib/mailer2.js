
"use strict";

const { ImapFlow } = require("imapflow");

// --------------------------------------------------
// Configuration
// --------------------------------------------------

const IMAP_HOST = "mail.gandi.net";
const IMAP_PORT = 993;
const IMAP_SECURE = true;

const IMAP_USER = "support@pimbuddy.com";
const IMAP_PASSWORD = "Thdfpb.2674"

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
// Delete all messages from INBOX
// --------------------------------------------------

async function main() {
  let lock;

  try {
    if (!IMAP_PASSWORD) {
      throw new Error("IMAP_PASSWORD environment variable is missing.");
    }

    console.log("Connecting to IMAP server...");
    console.log(`Server: ${IMAP_HOST}:${IMAP_PORT}`);
    console.log(`Username: ${IMAP_USER}`);

    await client.connect();

    console.log("IMAP connection successful!");

    // Lock INBOX for the duration of the operation.
    lock = await client.getMailboxLock("INBOX");

    try {
      const total = client.mailbox.exists;

      console.log("INBOX status:");
      console.log("Messages:", total);

      if (total > 0) {
        console.log("Deleting all messages...");

        // Mark all messages as deleted.
        await client.messageDelete("1:*");

        // Permanently remove deleted messages.
        await client.mailboxExpunge();

        console.log("All INBOX messages deleted.");
      } else {
        console.log("INBOX is already empty.");
      }

    } finally {
      lock.release();
    }

    // Verify mailbox contents.
    const status = await client.status("INBOX", {
      messages: true,
      unseen: true
    });

    console.log("INBOX after deletion:");
    console.log("Messages:", status.messages);
    console.log("Unread:", status.unseen);

    await client.logout();

    console.log("Disconnected from IMAP server.");

  } catch (error) {
    console.error("IMAP operation failed:");
    console.error(error.message);

    try {
      if (lock) {
        lock.release();
      }

      if (client.usable) {
        await client.logout();
      }
    } catch (cleanupError) {
      // Ignore cleanup errors.
    }

    process.exitCode = 1;
  }
}

// --------------------------------------------------
// Start application
// --------------------------------------------------

main();
