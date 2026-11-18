import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FirebaseAuth from '@firebase/auth';
import type { Auth, Persistence } from '@firebase/auth';
import { connectDevelopmentEmulator, getFirebaseApp } from './firebaseApp';
let accountAuth: Auth | undefined;
export function getAccountAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (accountAuth) return accountAuth;
  // Metro uses the SDK's React Native runtime entry. Its public TypeScript entry
  // omits the native-only persistence factory, so check that export at runtime.
  const native = FirebaseAuth as typeof FirebaseAuth & {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
  };
  if (!native.getReactNativePersistence)
    throw new Error('Firebase native persistence is unavailable');
  let auth: Auth;
  try {
    auth = native.initializeAuth(app, {
      persistence: native.getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'auth/already-initialized'))
      throw error;
    auth = native.getAuth(app);
  }
  accountAuth = connectDevelopmentEmulator(auth);
  return accountAuth;
}
