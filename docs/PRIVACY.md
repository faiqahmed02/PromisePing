# PromisePing privacy information

Guest promises are stored on your device. You can use the app without signing in. If you choose to create an account, Firebase Authentication handles your email address, sign-in, and verification or password-reset requests. Your password is used for authentication and is not saved by PromisePing. Firebase persists a session on the device until you sign out. There are no ads or analytics in the app.

If you explicitly enable Firestore sync, your account workspace’s promise titles, names, deadlines, reminder times, notes, statuses, and recent timeline events are sent to Firebase so you can use them on your other devices. Firestore access rules restrict the workspace to your account. Existing guest promises remain on the device unless you choose to copy them into the account. Linked contact phone numbers, email addresses, and contact IDs are never included in synced promise records.

Contact access is optional. Permission is requested only when you choose a contact. PromisePing reads the selected contact’s name, identifier, first phone number, and first email address, when available. It does not import your address book or modify contacts. You can always enter a name manually or unlink the contact.

Notifications are local. The operating system may display the person’s name and promise text on your lock screen. Adjust notification previews in device settings if this information is sensitive. No remote notification service is used.

Messages are generated from templates on your device. Copying places the text on your clipboard. Sharing or opening SMS, email, or WhatsApp passes the message and, where applicable, the selected recipient to the app you choose. PromisePing never sends a follow-up automatically or confirms delivery.

JSON backups contain the active workspace’s promises, selected contact details, notes, preferences, and timeline. Exporting lets you choose where to save or share them. Backups are not encrypted by PromisePing. Imported backups are validated and merged without overwriting existing promise IDs or applying their preferences. Importing into a synced workspace queues newly added records for sync.

You can delete individual promises. In a synced workspace, deletion propagates to other devices. **Clear all local data** signs you out and removes device copies, unsynced changes, and local reminders; it does not delete already-synced online copies, system backups, or exported files. **Delete account** requires your current password and removes the account’s Firestore promise documents and Firebase sign-in. A minimal deletion marker prevents an old device session from restoring the workspace. Guest promises are unaffected.

PromisePing does not implement app-level encryption of local databases or backups. Operating-system backups may contain local app data. Before publication, add a public support contact and verify store disclosures against the final binary and connected Firebase configuration.
