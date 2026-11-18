import type { FirebaseOptions } from '@firebase/app';
const options = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
} satisfies FirebaseOptions;
export const firebaseOptions = Object.values(options).every(Boolean) ? options : null;
// An emulator endpoint must never replace a production project's identity service.
export const emulatorUrl =
  __DEV__ && options.projectId?.startsWith('demo-')
    ? process.env.EXPO_PUBLIC_FIREBASE_AUTH_EMULATOR_URL?.trim()
    : undefined;
export const accountConfigured = firebaseOptions !== null;
