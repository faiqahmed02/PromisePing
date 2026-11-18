import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocsFromServer,
  getFirestore,
  initializeFirestore,
  limit,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  writeBatch,
  type Firestore,
} from '@firebase/firestore';
import { getAccountAuth } from '@/features/auth/client';
import { emulatorUrl } from '@/features/auth/config';
import { getFirebaseApp } from '@/features/auth/firebaseApp';
import { compareChanges, syncChangeSchema, syncDocumentId, type SyncChange } from './model';
let firestore: Firestore | undefined;
function database(uid: string) {
  if (getAccountAuth()?.currentUser?.uid !== uid) throw new Error('No matching Firebase session');
  if (firestore) return firestore;
  const app = getFirebaseApp();
  if (!app) throw new Error('Firebase is not configured');
  const instance = emulatorUrl
    ? initializeFirestore(app, { experimentalForceLongPolling: true })
    : getFirestore(app);
  if (emulatorUrl) {
    const endpoint = process.env.EXPO_PUBLIC_FIREBASE_FIRESTORE_EMULATOR_HOST?.trim();
    const match = endpoint?.match(/^([a-zA-Z0-9.-]+):(\d{1,5})$/);
    if (!match) throw new Error('Firestore emulator endpoint is not configured');
    connectFirestoreEmulator(instance, match[1], Number(match[2]));
  }
  firestore = instance;
  return firestore;
}
export function watchCloud(
  uid: string,
  receive: (changes: SyncChange[], fromCache: boolean) => void,
  fail: (error: unknown) => void,
) {
  const ref = collection(database(uid), 'users', uid, 'promises');
  return onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snapshot) => {
      try {
        const changes = snapshot
          .docChanges()
          .filter((item) => item.type !== 'removed' && !item.doc.metadata.hasPendingWrites)
          .map((item) => {
            const change = syncChangeSchema.parse(item.doc.data());
            if (item.doc.id !== syncDocumentId(change.id))
              throw new Error('Unexpected promise document ID');
            return change;
          });
        receive(changes, snapshot.metadata.fromCache);
      } catch (error) {
        fail(error);
      }
    },
    fail,
  );
}
export async function uploadChange(uid: string, change: SyncChange) {
  const db = database(uid);
  const ref = doc(db, 'users', uid, 'promises', syncDocumentId(change.id));
  return runTransaction(db, async (transaction) => {
    const current = await transaction.get(ref);
    if (current.exists()) {
      const remote = syncChangeSchema.parse(current.data());
      if (remote.id !== change.id) throw new Error('Unexpected promise document ID');
      if (compareChanges(remote, change) >= 0) return remote;
    }
    transaction.set(ref, change);
    return change;
  });
}
export async function deleteCloudWorkspace(uid: string) {
  const db = database(uid);
  await setDoc(doc(db, 'users', uid), { deleting: true });
  const page = query(collection(db, 'users', uid, 'promises'), limit(200));
  for (;;) {
    const batchData = await getDocsFromServer(page);
    if (batchData.empty) return;
    const batch = writeBatch(db);
    batchData.forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
}
