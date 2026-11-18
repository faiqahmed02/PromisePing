# PromisePing

**Never forget a promise.** An offline-first Expo / React Native app for remembering commitments and following up kindly. Guest use needs no account, Firebase setup, or AI subscription. Optional Firebase Authentication and Firestore sync provide a separate workspace across devices.

## Run

Use Node 24 LTS and npm (this repository uses `package-lock.json`).

```sh
npm ci
npx expo start
# Browser preview
npx expo start --web
```

For native development, install a development build on your device, then run `npx expo start --dev-client`. Native dependencies and permission/config changes require a new binary. Expo Go is not the release verification target. Check that any Expo Go version you use supports SDK 58.

```sh
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile development --platform ios
```

The existing Expo owner and project ID are retained. Bundle/package identifier: `com.faiqahmed02.PromisePing`. Verify ownership and desired store identifiers before the first store build. iOS device builds require Apple signing and device provisioning; Android and iOS cloud builds require your Expo account. No cloud builds, paid jobs, store submissions, or signing changes were performed during implementation.

## Firebase setup

See the [Firebase setup and emulator guide](docs/FIREBASE.md) for account configuration, private Firestore rules, and sync behavior.

## Use

1. Finish or skip the three-step welcome.
2. Tap **Add Promise**, enter a title and name, and select a deadline. Tomorrow at 17:00 local time is the default. The default reminder is on the due date.
3. Save. Notification permission is requested only if a reminder was selected. Permission denial never prevents saving.
4. Open a promise to edit it, change its deadline, complete, cancel, restore, or delete it.
5. Choose **Write a follow-up**, select a tone, edit the message, then copy or share. Messages are never sent automatically; sharing does not assert delivery.
6. Search and filter History, or change appearance, time format, reminder defaults, and tone in Settings.
7. For cross-device sync, open **Settings → Account**, sign in, and enable sync. Guest promises can be copied explicitly.
8. Export JSON backups or import validated JSON. Imports add missing promise IDs without overwriting local records or preferences. Exported backups include preferences for portability, but preferences are not automatically applied when merging.

## Checks

```sh
npm run typecheck
npx expo lint --no-cache
npm test
npm run format:check
npx expo install --check
npx expo-doctor
# Check Metro compilation without creating native projects or signing builds
npx expo export --platform all
```

Tests cover validation, creation/edit/status transitions, overdue boundaries, templates, notification reconciliation, backup validation, duplicate imports, concurrent saves, repository persistence, SQLite migrations and rollback, onboarding, and the two-field creation form. SQLite integration tests use Node's actual SQLite engine through an adapter; native Expo SQLite still requires device testing. Decorative icons are mocked in component tests.

The browser preview uses localStorage with the same repository contract. iOS and Android use SQLite. The browser explicitly reports native notifications/contacts as unavailable and is not a substitute for native testing.

## Architecture

- `src/app`: Expo Router stack and Home / History / Settings tabs. Add/edit is a modal; details and follow-up are stack screens.
- `src/components`: shared accessible primitives, date controls, onboarding, and memoized promise cards.
- `src/features/promises`: strict Zod schemas, pure lifecycle functions, date helpers.
- `src/database`: SQLite migrations, parameterized repository operations, indexed queries, foreign keys, WAL, and secure deletion. Promise/event mutations are transactional.
- `src/store`: Zustand state and a serial mutation queue. Persistence completes before optional notification work; reminder failures show a warning without losing the promise.
- `src/features/reminders`: a pure reconciliation policy and native Expo Notifications adapter. Stable OS identifiers and content signatures recover from interrupted saves and remove obsolete reminders. Notification taps resolve only existing promise IDs.
- `src/features/templates`: translated, local message generation.
- `src/features/backup`: strict, versioned, size-limited JSON validation and platform file adapters.
- `src/locales`: all application copy and templates. English is the initial dictionary; add locale dictionaries here and extend the settings locale schema. Date formatting uses the device locale. Logical alignment prepares layouts for RTL; actual translated/RTL layouts need QA before enabling another language.
- `src/theme`: semantic light/dark tokens. Native StyleSheet-style objects provide Expo-compatible styling without an additional styling runtime. Safe areas, font scaling, 44-point controls, and system reduced-motion settings are respected.

Stored timestamps are normalized to UTC. Display uses local time. Overdue status is derived from the clock every 30 seconds and when the app returns to the foreground; terminal statuses remain unchanged. Reminder offsets use calendar-day arithmetic to preserve local wall-clock time across DST transitions. Once a reminder is saved it is an absolute timestamp; travelling between time zones does not move it.

## Notifications and platform limits

- Reminders are one-shot, best-effort local notifications. Focus modes, permissions, battery optimization, vendor restrictions, and OS scheduling affect delivery. Exact-alarm privileges are not requested.
- Up to the nearest 60 future reminders are queued, leaving room below the iOS pending-notification ceiling. Reopening the app reconciles and queues later reminders. If you have more than 60 reminders and never reopen, later reminders are not guaranteed to be queued. Details show whether each reminder is scheduled.
- Past reminders are not replayed immediately. The promise is saved and a warning is shown. Completed/cancelled records never retain scheduled reminders; restoring only queues a future reminder.
- Permission denial is visible in Settings; device settings can be opened on iOS/Android. The app does not register remote push tokens.
- Contact permission is optional. Only the selected contact is read; manual entry always works. SDK 58 uses `Contact.presentPicker()` and `getDetails()`.
- SMS and mail need configured handlers. Phone numbers retain their international format; no country code is guessed. WhatsApp uses its supported HTTPS share link with recipient selection. External apps and native sharing require physical-device checks.
- JSON backup sharing depends on a native share target; browser export downloads a file. Backups contain personal information and are not encrypted by the app. Import is capped at 20 MB, 10,000 promises, and 100,000 events. Deletion does not remove exported or OS-managed backups.
- The app loads the local promise collection into memory and virtualizes lists. Automated scheduling tests cover 300 records. Very large collections and low-end-device performance remain release QA items.

See [implementation report](docs/IMPLEMENTATION.md), [device and release checklist](docs/RELEASE.md), and [privacy information](docs/PRIVACY.md).

## Release builds

```sh
npx eas-cli@latest build --profile preview --platform android
npx eas-cli@latest build --profile production --platform android
npx eas-cli@latest build --profile production --platform ios
# After release QA, signing, store records, and disclosures are complete:
npx eas-cli@latest submit --profile production --platform android
npx eas-cli@latest submit --profile production --platform ios
```

Native directories are generated by Expo Continuous Native Generation and ignored by Git. Configure native behavior in `app.json` and config plugins. If native directories already exist from local development, regenerate them through Expo tooling after config changes; do not edit generated source by hand.

## Future possibilities

AI suggestions, recurring commitments, shared tracking, voice/screenshot capture, smart reminders, calendars, subscriptions, and home-screen widgets are intentionally outside this MVP.
