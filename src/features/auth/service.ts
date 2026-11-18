import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from '@firebase/auth';
import { t } from '@/locales';
import { getAccountAuth } from './client';
import { errorCode, type Credentials } from './validation';
export type AccountIdentity = { uid: string; email: string | null; emailVerified: boolean };
function identity(user: User | null): AccountIdentity | null {
  return user ? { uid: user.uid, email: user.email, emailVerified: user.emailVerified } : null;
}
function auth() {
  const instance = getAccountAuth();
  if (!instance) throw new Error(t.auth.unavailable);
  return instance;
}
function signedInUser() {
  const user = auth().currentUser;
  if (!user) throw new Error(t.auth.invalidCredentials);
  return user;
}
export function observeAccount(
  onChange: (user: AccountIdentity | null) => void,
  onError: (error: Error) => void,
) {
  return onAuthStateChanged(auth(), (user) => onChange(identity(user)), onError);
}
export async function authenticate(mode: 'signIn' | 'signUp', credentials: Credentials) {
  const action = mode === 'signUp' ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
  await action(auth(), credentials.email, credentials.password);
}
export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth(), email);
  } catch (error) {
    if (errorCode(error) !== 'auth/user-not-found') throw error;
  }
}
export async function verifyEmail() {
  await sendEmailVerification(signedInUser());
}
export async function refreshAccount() {
  const user = signedInUser();
  await reload(user);
  return identity(auth().currentUser);
}
export async function signOutAccount() {
  const instance = getAccountAuth();
  if (!instance) return;
  await instance.authStateReady();
  await signOut(instance);
}
export async function deleteAccount(password: string) {
  const user = signedInUser();
  if (!user.email) throw new Error(t.auth.invalidCredentials);
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  const { deleteCloudWorkspace } = await import('@/features/sync/firestore');
  await deleteCloudWorkspace(user.uid);
  await deleteUser(user);
}
