# Firebase Authentication and Firestore sync

PromisePing works as a guest app without any Firebase project. The **Settings → Account** screen supports email/password sign-up and sign-in, reset email requests, email verification, persistent sessions, sign-out, and account deletion when Firebase is configured. A signed-in user can enable a separate synced workspace and explicitly copy guest promises into it.

## Connect your project

1. In the [Firebase console](https://console.firebase.google.com/), create or select the project you want to use. Register a **Web app** under Project settings and copy its client config. The same public config is used by the Expo app on Android, iOS, and web.
2. Under **Authentication → Sign-in method**, enable **Email/Password**. Set your desired password policy, email templates, and authorized domains for web use. Enable email enumeration protection for production. App sign-up also requires at least eight characters.
3. Create a **Cloud Firestore** database. Review the included [`firestore.rules`](../firestore.rules) and [`firestore.indexes.json`](../firestore.indexes.json). Deploy them to the intended project after reviewing any existing rules and indexes:

   ```sh
   firebase deploy --only firestore:rules,firestore:indexes --project YOUR_PROJECT_ID
   ```

4. Copy `.env.example` to `.env.local` and fill `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, and `EXPO_PUBLIC_FIREBASE_APP_ID` from the Web app config. Keep emulator variables empty for production. These values are public client identifiers; service-account keys, private keys, and admin credentials do not belong in the app. For EAS, provide the same public variables in the environment used by the build.
5. Restart Metro and fully reload the app. Build a fresh iOS/Android development binary because native AsyncStorage was added. Go to **Settings → Account** to sign in, then choose **Enable sync**. Sign in to the same account on another device and enable sync there.

No Firebase project was provisioned, no provider settings were changed, and no rules were deployed to the cloud during implementation. A CLI project lookup found no project named PromisePing. The emulator provides working verification without a live project or real user credentials.

## Local emulator

Use Firebase CLI and a Java runtime supported by its Firestore emulator (the tested environment used Java 21). Start both emulators from the repository root:

```sh
firebase emulators:start --only auth,firestore --project demo-promiseping
```

With the emulators running, test the real SDK and rules using synthetic accounts:

```sh
node scripts/firebase-smoke.mjs
```

For an isolated browser test, start Metro with development-only variables:

```sh
EXPO_PUBLIC_FIREBASE_API_KEY=demo-key \
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-promiseping.firebaseapp.com \
EXPO_PUBLIC_FIREBASE_PROJECT_ID=demo-promiseping \
EXPO_PUBLIC_FIREBASE_APP_ID=1:123:web:demo \
EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL=http://127.0.0.1:9099 \
EXPO_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 \
npx expo start --web --port 8092 --offline
```

Emulator connections only activate in development for `demo-*` projects. The test suite uses localhost and does not send real email. For a native emulator/device, use the development host address reachable from that device; a physical device cannot reach your computer’s `127.0.0.1`. Do not expose emulator ports publicly.

## Sync behavior

- The guest workspace and each Firebase UID have separate local databases. Sign-in by itself does not upload or switch guest promises. Turning on sync opens the account workspace. **Copy guest promises** explicitly copies records that do not already exist in the account, keeping the original guest records on the device.
- The SQLite migration adds a durable outbox. Record edits, timeline events, and queued writes are committed together. Firestore receives changes while the app is active; failed/offline uploads stay in the queue. Browser previews use isolated localStorage keys with the same contract.
- A Firestore listener applies validated remote changes. Conflicts resolve by the most recent client clock value, with a deterministic tie-breaker. Large clock skew can affect which edit wins. Deletions sync as tombstones so a stale queued edit cannot restore an older record. Sync includes up to 250 recent timeline entries per promise; older entries stay in their local workspace.
- Firestore documents live under `users/{uid}/promises/{id}`. Rules reject cross-account reads and writes, including any upload of linked phone numbers, emails, contact IDs, or OS notification IDs. Names, titles, notes, due dates, reminder times, statuses, and recent timeline events are synced. Device notification permissions are local; each device schedules its own eligible reminders for the active workspace.
- Sign-out and switching to guest stop syncing and hide the account cache. Pending account edits stay on the device until you return to that account. Clearing local data signs out, removes cached workspaces and queued edits, and does not delete already-synced online records.
- Account deletion requires the current password and an online connection. The app locks the account’s Firestore workspace against writes, deletes its synced documents, deletes the Firebase sign-in, and clears that account’s local cache. If interrupted, retry deletion; the lock prevents other devices from recreating the records. A minimal UID deletion marker remains. Guest records are unaffected.

## Verification and release limits

Automated tests cover outbox persistence and acknowledgment, validation of synced records, removal of device-only contact fields, and conflict ordering. The local Firebase smoke test checks email/password operations, two clients sharing a workspace, owner-only rules, and deletion. A phone-sized browser check created a promise in one browser origin and verified it appeared in another after sign-in. Marking it done in the second origin updated the first, and signing out returned to an isolated guest workspace. A browser reload preserved the Firebase session. Real-project deployment and physical Android/iOS session persistence, offline restart, and notification testing still require a configured project and installed device builds.

References: [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/), [Expo public environment variables](https://docs.expo.dev/guides/environment-variables/), [Firebase password authentication](https://firebase.google.com/docs/auth/web/password-auth), [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions), [security rules](https://firebase.google.com/docs/firestore/security/rules-conditions), and [Firebase emulators](https://firebase.google.com/docs/emulator-suite/connect_firestore).
