import { AppState } from 'react-native';
import { getAccountAuth } from '@/features/auth/client';
import { errorCode } from '@/features/auth/validation';
import { useAppStore, type SyncStatus } from '@/store/useAppStore';
import { uploadChange, watchCloud } from './firestore';
export function startWorkspaceSync(uid: string) {
  let stopped = false;
  let busy = false;
  let serverSeen = false;
  const current = () =>
    !stopped &&
    getAccountAuth()?.currentUser?.uid === uid &&
    useAppStore.getState().scope === uid &&
    useAppStore.getState().settings.syncAccountId === uid;
  function status(syncStatus: SyncStatus) {
    if (current()) useAppStore.setState({ syncStatus });
  }
  function fail(error: unknown) {
    const code = errorCode(error);
    status(code === 'unavailable' || code === 'deadline-exceeded' ? 'waiting' : 'error');
  }
  async function flush() {
    if (busy || !serverSeen || !current()) return;
    busy = true;
    try {
      const queued = await useAppStore.getState().pendingSync(uid);
      if (queued.length) status('syncing');
      for (const change of queued) {
        if (!current()) return;
        const winner = await uploadChange(uid, change);
        if (current()) await useAppStore.getState().applySync(uid, [winner]);
      }
      status((await useAppStore.getState().pendingSync(uid)).length ? 'waiting' : 'synced');
    } catch (error) {
      fail(error);
    } finally {
      busy = false;
    }
  }
  const connectionTimer = setTimeout(() => {
    if (!serverSeen && useAppStore.getState().syncStatus === 'connecting') status('waiting');
  }, 8000);
  const unwatch = watchCloud(
    uid,
    (changes, fromCache) => {
      if (!current()) return;
      serverSeen = !fromCache;
      if (fromCache) status('waiting');
      void useAppStore.getState().applySync(uid, changes).then(flush).catch(fail);
    },
    fail,
  );
  const unsub = useAppStore.subscribe((state, previous) => {
    if (state.syncRevision !== previous.syncRevision) {
      if (!serverSeen) status('waiting');
      else void flush();
    }
  });
  const app = AppState.addEventListener('change', (state) => {
    if (state === 'active') void flush();
  });
  const timer = setInterval(() => {
    if (AppState.currentState === 'active' || AppState.currentState === null) void flush();
  }, 15000);
  return () => {
    stopped = true;
    clearTimeout(connectionTimer);
    unwatch();
    unsub();
    app.remove();
    clearInterval(timer);
  };
}
