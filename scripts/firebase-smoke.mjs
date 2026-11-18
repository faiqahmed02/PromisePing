// Run against the local Firebase Emulator Suite only. Never accepts a cloud project.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { deleteApp, initializeApp } from '@firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from '@firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  setDoc,
  terminate,
  writeBatch,
} from '@firebase/firestore';
const projectId = 'demo-promiseping';
const suffix = randomUUID();
const clients = [];
function client(name) {
  const app = initializeApp(
    { apiKey: 'demo-key', projectId, appId: '1:123:web:demo' },
    `${name}-${suffix}`,
  );
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
  const item = { app, auth, db };
  clients.push(item);
  return item;
}
function observe(ref, predicate) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      stop();
      reject(new Error('Timed out waiting for Firestore snapshot'));
    }, 12000);
    const stop = onSnapshot(
      ref,
      (snap) => {
        if (!snap.metadata.fromCache && predicate(snap.data())) {
          clearTimeout(timer);
          stop();
          resolve(snap.data());
        }
      },
      (error) => {
        clearTimeout(timer);
        stop();
        reject(error);
      },
    );
  });
}
try {
  const first = client('first'),
    second = client('second'),
    stranger = client('stranger');
  const email = `sync-${suffix}@example.test`,
    password = `Local-test-${suffix}!`;
  const { user } = await createUserWithEmailAndPassword(first.auth, email, password);
  await sendEmailVerification(user);
  await sendPasswordResetEmail(first.auth, email);
  await assert.rejects(signInWithEmailAndPassword(second.auth, email, 'incorrect'));
  const signedIn = await signInWithEmailAndPassword(second.auth, email, password);
  assert.equal(signedIn.user.uid, user.uid);
  await createUserWithEmailAndPassword(stranger.auth, `other-${suffix}@example.test`, password);
  const a = doc(first.db, 'users', user.uid, 'promises', 'p-smoke');
  const b = doc(second.db, 'users', user.uid, 'promises', 'p-smoke');
  const foreign = doc(stranger.db, 'users', user.uid, 'promises', 'p-smoke');
  const now = new Date().toISOString(),
    due = new Date(Date.now() + 86400000).toISOString();
  const payload = {
    version: 1,
    id: 'smoke',
    clock: Date.now(),
    nonce: 'test-one',
    events: [],
    record: {
      id: 'smoke',
      title: 'Share a brief',
      personName: 'Fixture',
      promisedAt: now,
      dueAt: due,
      createdAt: now,
      updatedAt: now,
      status: 'pending',
    },
  };
  await setDoc(a, payload);
  assert.equal((await getDocFromServer(b)).data().record.title, 'Share a brief');
  await assert.rejects(getDocFromServer(foreign), { code: 'permission-denied' });
  await assert.rejects(setDoc(foreign, payload), { code: 'permission-denied' });
  await assert.rejects(
    setDoc(a, { ...payload, record: { ...payload.record, contactPhone: 'private' } }),
    { code: 'permission-denied' },
  );
  const seen = observe(b, (data) => data?.record?.status === 'completed');
  await setDoc(a, {
    ...payload,
    clock: payload.clock + 1,
    nonce: 'test-two',
    record: { ...payload.record, status: 'completed' },
  });
  await seen;
  await setDoc(a, { ...payload, clock: payload.clock + 2, nonce: 'test-three', record: null });
  assert.equal((await getDocFromServer(b)).data().record, null);
  await setDoc(doc(first.db, 'users', user.uid), { deleting: true });
  await assert.rejects(setDoc(a, payload), { code: 'permission-denied' });
  const batch = writeBatch(first.db);
  batch.delete(a);
  await batch.commit();
  assert.equal((await getDocFromServer(b)).exists(), false);
  await signOut(second.auth);
  await assert.rejects(getDocFromServer(b), { code: 'permission-denied' });
  await deleteUser(user);
  await deleteUser(stranger.auth.currentUser);
  console.log(
    'Firebase emulator smoke passed: account creation, login, reset/verification requests, live sync, owner-only rules, tombstone, and cleanup.',
  );
} finally {
  await Promise.allSettled(
    clients.map(async ({ app, db }) => {
      await terminate(db);
      await deleteApp(app);
    }),
  );
}
