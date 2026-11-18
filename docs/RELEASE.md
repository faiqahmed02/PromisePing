# Device and release verification

Implementation is available for verification. Store-ready status requires the unchecked native checks below; no physical-device or signed-build result is claimed.

## Automated and browser evidence

- Jest tests exercise the domain, actual SQL engine, repository/store coordination, backup handling, reminder policy, onboarding, and creation form.
- A browser smoke check created a real local test record, edited its deadline and notes, generated and edited a professional follow-up, opened clipboard feedback, marked it completed, reloaded, and verified persistence and the History entry.
- A 393 × 852 browser viewport was inspected. A clipped tab-label issue and an empty-notes rendering warning were corrected. Light and dark themes were inspected. Browser data remains separate from native SQLite.
- The browser reports notifications as unavailable, rather than simulating successful scheduling.
- `.maestro/smoke.yaml` is a native smoke-flow starter for an installed preview/development build. It has not been executed here. It creates a clearly named smoke-test record, completes it, relaunches, and checks History. Run on an isolated test installation using `maestro test .maestro/smoke.yaml` after installing Maestro from its official distribution.

## Physical Android and iOS — pending

Use both physical platforms and record device model, OS version, build ID, date, and results. Test with networking disabled after installing the binary.

- [ ] First launch, skip, all onboarding steps, app restart, saved preferences.
- [ ] Record a typical promise in under 30 seconds; test keyboard dismissal, small screens, long names/titles/notes, landscape restrictions, and font scaling.
- [ ] Hundreds of records: scroll/search/filter/sort smoothly on a budget Android and an older iPhone.
- [ ] Save, edit, reschedule, complete, cancel, restore, delete, and verify timeline and persistence after force quit/relaunch.
- [ ] Notification permission: allow, deny, permanently deny, allow via Settings, revoke while backgrounded. Saving always succeeds independently of permission.
- [ ] Schedule a reminder a few minutes ahead: foreground, background, terminated app, locked screen. Record actual timing, including Focus/battery restrictions. Do not claim guaranteed delivery.
- [ ] Tap a notification from a terminated and running app: exactly one matching details screen. Taps for deleted records do nothing safely.
- [ ] Change deadline/reminder: old notification gone; one replacement present. Complete/cancel/delete: no stale scheduled notification. Reopen after interrupted scheduling; no duplicates.
- [ ] Past reminders, custom reminder validation, 60+ future reminders, local DST boundaries, time-zone travel, and 12/24-hour overrides.
- [ ] Contact denial, limited contact access, selected contact, cancellation of picker, manual name, unlink. Inspect final permissions: READ_CONTACTS only on Android, no WRITE_CONTACTS.
- [ ] Copy, edit, native share cancellation, SMS/email/WhatsApp installed and absent, international phone numbers. Verify draft contents; never send to a real person during QA.
- [ ] VoiceOver/TalkBack labels, focus order, 44-point targets, reduced motion, contrast, dark mode, system appearance changes, safe areas, Android back and iOS swipe gestures.
- [ ] Export, import on another device, duplicate import, corrupt/oversized/future-version files, existing local changes, missing share targets, and imported contact/reminder data.
- [ ] Clear all data after exporting an isolated test backup. Confirm records, timeline, preferences, and pending reminders are removed; exported copies remain under user control.

## Store preparation — pending

- [ ] Configure Firebase Authentication and Firestore with the included rules and indexes. Verify cold-start sign-in, offline restart and queued edits, guest/account separation, two-device sync, and deletion on physical devices. See [Firebase setup](FIREBASE.md).
- [ ] Verify the retained Expo project ownership and application identifiers before registering store records.
- [ ] Run Expo Doctor, TypeScript, ESLint, Jest, formatting, and production Metro exports on the release commit.
- [ ] Review remaining npm audit advisories and upstream Expo/Jest fixes. The implementation audit found 21 moderate and 1 low flagged package entries in the production dependency tree, with no high/critical entries. Do not use an SDK-breaking forced downgrade as a blanket fix.
- [ ] Produce and install signed Android/iOS builds through EAS; verify SDK-required OS minimums against the generated binaries.
- [ ] Inspect final native permission manifests and privacy manifests. Contacts are optional; notifications are local, with no push credentials needed.
- [ ] Add a publisher support address and host the privacy information at a stable public URL. Complete App Store privacy and Google Play Data Safety forms against the actual binary.
- [ ] Prepare actual-device screenshots, descriptions, age rating, support URL, and store assets. The repository includes a deterministic original bell launcher mark and splash configuration; inspect launcher variants on both devices.
- [ ] Set production version/build numbers, provisioning, signing, store records, and submission credentials. Submit only after acceptance testing.

## Constraints

Guest mode is local-only; account workspaces can sync to Firestore. App-level database encryption, forensic erasure guarantees, recurring reminders, translated locales, and remote notifications are not implemented. OS/device backups may include local data. A public privacy/support endpoint and signed binaries cannot be completed without publisher/account details and release credentials.
