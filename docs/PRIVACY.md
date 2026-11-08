# PromisePing privacy information

PromisePing keeps promises, names, selected contact details, deadlines, notes, preferences, and an activity timeline in local app storage. There is no account system, backend, advertising, analytics, or automatic cloud sync in this version.

Contact access is optional. Permission is requested only when you choose a contact. The app opens the system contact picker and saves only the selected contact's name, identifier, first phone number, and first email address, when available. It does not import your address book or modify contacts. You can unlink a contact and always enter a name manually.

Notifications are local. The operating system receives the reminder title, person name, and promise text to display on your device, potentially including the lock screen. Adjust notification previews in device settings if this information is sensitive. No push notification token or remote notification service is required.

Messages are generated from templates on your device. Copying places the text on your system clipboard. Sharing or opening SMS, email, or WhatsApp passes the message and, when applicable, the selected recipient to another app of your choice. That app's privacy practices apply. PromisePing never automatically sends a message or confirms delivery.

JSON backups contain promise records, selected contact details, notes, settings, and the event timeline. Exporting lets you choose where to save or share this data. Imported backups are validated and merged without overwriting existing IDs. Restoring preferences from a backup is not automatic. Backup files you export are not deleted when you clear app data.

You can delete individual promises, including their timeline, or clear all app data in Settings. Associated scheduled reminders are cancelled. SQLite secure deletion is enabled, but the app does not claim forensic erasure of operating-system snapshots, device backups, or exported files. Operating-system device backups may include app data. Uninstalling ordinarily removes local app data; behavior of restored device backups is controlled by the operating system.

The app does not implement its own database or backup encryption. Use device security and protect exported files. No claim of end-to-end encryption is made.

Before store publication, the publisher must add a public support contact, publish this information at a stable URL, and verify that App Store privacy and Play Data Safety disclosures match the final binary and any future dependencies. This file documents implemented behavior and is not a completed store submission.
