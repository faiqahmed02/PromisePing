import { getAuth, type Auth } from '@firebase/auth';
import { connectDevelopmentEmulator, getFirebaseApp } from './firebaseApp';
export function getAccountAuth(): Auth | null {
  const app = getFirebaseApp();
  // Firebase's browser default persists the session across reloads.
  return app ? connectDevelopmentEmulator(getAuth(app)) : null;
}
