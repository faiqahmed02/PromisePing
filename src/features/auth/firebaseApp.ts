import { getApps, initializeApp } from '@firebase/app';
import { connectAuthEmulator, type Auth } from '@firebase/auth';
import { emulatorUrl, firebaseOptions } from './config';
const appName = 'promiseping-account';
export function getFirebaseApp() {
  if (!firebaseOptions) return null;
  return getApps().find((app) => app.name === appName) ?? initializeApp(firebaseOptions, appName);
}
export function connectDevelopmentEmulator(auth: Auth) {
  if (emulatorUrl && !auth.emulatorConfig)
    connectAuthEmulator(auth, emulatorUrl, { disableWarnings: true });
  return auth;
}
