import { accountConfigured } from '@/features/auth/config';
import { create } from 'zustand';
import { createRepository, Repository } from '@/database/repository';
import {
  PromiseRecord,
  PromiseEvent,
  PromiseInput,
  Settings,
  defaultSettings,
  makeRecord,
  newId,
  transition,
} from '@/features/promises/model';
import { notificationPermission, notificationPort, Permission } from '@/features/reminders/service';
import { notificationIdentifier, reconcileReminders } from '@/features/reminders/policy';
import { parseBackup } from '@/features/backup/schema';
import { t } from '@/locales';
import {
  compareChanges,
  localizeChange,
  prepareChange,
  type SyncChange,
  type IncomingChange,
} from '@/features/sync/model';
let repository: Repository | undefined;
let guest: Repository | undefined;
const accountRepositories = new Map<string, Repository>();
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work);
  queue = next.catch(() => {});
  return next;
}
function repo() {
  if (!repository) throw new Error(t.errors.load);
  return repository;
}
function guestRepo() {
  if (!guest) throw new Error(t.errors.load);
  return guest;
}
async function accountRepo(id: string) {
  let selected = accountRepositories.get(id);
  if (!selected) {
    selected = await createRepository(id);
    accountRepositories.set(id, selected);
  }
  return selected;
}
async function changesFor(
  records: { id: string; record: PromiseRecord | null; events: PromiseEvent[] }[],
) {
  if (!useAppStore.getState().scope || !repo().sync) return undefined;
  const versions = new Map(
    (await repo().sync!.entries()).map((entry) => [entry.change.id, entry.change]),
  );
  return records.map(({ id, record, events }) =>
    prepareChange(id, record, events, versions.get(id)),
  );
}
async function persistRecord(record: PromiseRecord, event: PromiseEvent) {
  const changes = await changesFor([
    { id: record.id, record, events: [...useAppStore.getState().events, event] },
  ]);
  await repo().save(record, event, changes?.[0]);
  if (changes) useAppStore.setState((state) => ({ syncRevision: state.syncRevision + 1 }));
}
export type SyncStatus = 'off' | 'connecting' | 'waiting' | 'syncing' | 'synced' | 'error';
const eventFor = (id: string, type: PromiseEvent['type']): PromiseEvent => ({
  id: newId(),
  promiseId: id,
  type,
  at: new Date().toISOString(),
});
interface AppState {
  ready: boolean;
  error: string | null;
  warning: string | null;
  promises: PromiseRecord[];
  events: PromiseEvent[];
  settings: Settings;
  permission: Permission;
  now: number;
  scope: string | null;
  restoringWorkspace: boolean;
  syncStatus: SyncStatus;
  syncRevision: number;
  syncAttempt: number;
  setSyncAccount(uid?: string): Promise<void>;
  selectWorkspace(uid: string | null): Promise<void>;
  pendingSync(uid: string): Promise<SyncChange[]>;
  applySync(uid: string, changes: SyncChange[]): Promise<void>;
  copyGuestPromises(): Promise<void>;
  eraseAccountCache(uid: string): Promise<void>;
  retrySync(): void;
  initialize(): Promise<void>;
  refresh(): Promise<void>;
  dismissWarning(): void;
  save(
    input: PromiseInput,
    id?: string,
    contact?: Partial<Pick<PromiseRecord, 'contactId' | 'contactPhone' | 'contactEmail'>>,
    workspace?: string | null,
  ): Promise<string>;
  changeStatus(id: string, status: 'pending' | 'completed' | 'cancelled'): Promise<void>;
  remove(id: string): Promise<void>;
  updateSettings(patch: Partial<Settings>): Promise<void>;
  requestPermission(): Promise<void>;
  clear(): Promise<void>;
  importBackup(raw: string): Promise<void>;
  exportBackup(): string;
}
async function reload() {
  const data = await repo().load();
  useAppStore.setState({ promises: data.promises, events: data.events, now: Date.now() });
}
async function switchWorkspace(uid: string | null) {
  if (useAppStore.getState().scope === uid) return;
  const selected = uid ? await accountRepo(uid) : guestRepo();
  const data = await selected.load();
  repository = selected;
  useAppStore.setState({
    scope: uid,
    promises: data.promises,
    events: data.events,
    warning: null,
    now: Date.now(),
  });
  await syncSafely();
}
async function mergeImport(promises: PromiseRecord[], events: PromiseEvent[]) {
  const current = useAppStore.getState();
  const existing = new Set(current.promises.map((p) => p.id));
  const added = promises
    .filter((p) => !existing.has(p.id))
    .map((p) => ({ ...p, notificationId: null }));
  const ids = new Set(added.map((p) => p.id));
  const eventIds = new Set(current.events.map((e) => e.id));
  const newEvents = [
    ...events.filter((e) => ids.has(e.promiseId) && !eventIds.has(e.id)),
    ...added.map((p) => eventFor(p.id, 'imported')),
  ];
  const changes = await changesFor(
    added.map((record) => ({ id: record.id, record, events: newEvents })),
  );
  await repo().importData(added, newEvents, changes);
  if (changes?.length) useAppStore.setState((state) => ({ syncRevision: state.syncRevision + 1 }));
  await reload();
  await syncSafely();
}
async function syncReminders() {
  const permission = await notificationPermission();
  useAppStore.setState({ permission });
  const records = useAppStore.getState().promises;
  const ids = await reconcileReminders(records, notificationPort, permission === 'granted');
  for (const p of records) {
    const id = ids.get(p.id) ?? null;
    if ((p.notificationId ?? null) !== id) await repo().save({ ...p, notificationId: id });
  }
  await reload();
}
async function syncSafely() {
  try {
    await syncReminders();
  } catch {
    useAppStore.setState({ warning: t.errors.notifications });
    await reload();
  }
}
async function cancelReminder(p: PromiseRecord) {
  await notificationPort.cancel(notificationIdentifier(p.id));
  if (p.notificationId && p.notificationId !== notificationIdentifier(p.id))
    await notificationPort.cancel(p.notificationId);
}
export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  error: null,
  warning: null,
  promises: [],
  events: [],
  settings: defaultSettings,
  permission: 'undetermined',
  now: Date.now(),
  scope: null,
  restoringWorkspace: false,
  syncStatus: 'off',
  syncRevision: 0,
  syncAttempt: 0,
  setSyncAccount: (uid) =>
    serial(async () => {
      const previous = get().settings;
      const settings = {
        ...previous,
        syncAccountId: uid,
        cachedAccountIds: uid
          ? [...new Set([...(previous.cachedAccountIds ?? []), uid])]
          : previous.cachedAccountIds,
      };
      await guestRepo().settings(settings);
      set({ settings, syncStatus: uid ? 'connecting' : 'off', restoringWorkspace: false });
      if (!uid) {
        if (get().scope) await switchWorkspace(null);
        else await syncSafely();
      }
    }),
  selectWorkspace: (uid) =>
    serial(async () => {
      if (uid && get().settings.syncAccountId !== uid) return;
      await switchWorkspace(uid);
      set({ restoringWorkspace: false });
    }),
  pendingSync: (uid) =>
    serial(async () => {
      if (get().scope !== uid || get().settings.syncAccountId !== uid) return [];
      return ((await repo().sync?.entries()) ?? [])
        .filter((entry) => entry.queued)
        .map((entry) => entry.change);
    }),
  applySync: (uid, changes) =>
    serial(async () => {
      if (get().scope !== uid || get().settings.syncAccountId !== uid || !repo().sync) return;
      const sync = repo().sync!;
      const versions = new Map((await sync.entries()).map((entry) => [entry.change.id, entry]));
      const local = new Map(get().promises.map((p) => [p.id, p]));
      const incoming: IncomingChange[] = [];
      const ack: string[] = [];
      for (const change of changes) {
        const existing = versions.get(change.id);
        const order = existing ? compareChanges(change, existing.change) : 1;
        if (order > 0) incoming.push(localizeChange(change, local.get(change.id)));
        else if (order === 0 && existing?.queued) ack.push(change.id);
      }
      if (!incoming.length && !ack.length) return;
      await sync.apply(incoming, ack);
      if (incoming.length) {
        await reload();
        await syncSafely();
      }
    }),
  copyGuestPromises: () =>
    serial(async () => {
      if (!get().scope) throw new Error(t.sync.notEnabled);
      const local = await guestRepo().load();
      await mergeImport(local.promises, local.events);
    }),
  eraseAccountCache: (uid) =>
    serial(async () => {
      if (get().scope === uid) await switchWorkspace(null);
      await (await accountRepo(uid)).clear();
      const settings = {
        ...get().settings,
        syncAccountId:
          get().settings.syncAccountId === uid ? undefined : get().settings.syncAccountId,
        cachedAccountIds: get().settings.cachedAccountIds?.filter((id) => id !== uid),
      };
      await guestRepo().settings(settings);
      set({ settings });
    }),
  retrySync: () => set((state) => ({ syncAttempt: state.syncAttempt + 1 })),
  initialize: () =>
    serial(async () => {
      try {
        set({ error: null });
        accountRepositories.clear();
        guest = await createRepository();
        repository = guest;
        const data = await guest.load();
        const restoringWorkspace =
          accountConfigured && data.settings.onboarding && !!data.settings.syncAccountId;
        set({ ...data, scope: null, ready: true, restoringWorkspace, now: Date.now() });
        if (!restoringWorkspace) await syncSafely();
      } catch {
        set({ error: t.errors.load, ready: false });
      }
    }),
  refresh: () =>
    serial(async () => {
      set({ now: Date.now() });
      if (repository && !get().restoringWorkspace) await syncSafely();
    }),
  dismissWarning: () => set({ warning: null }),
  save: (input, id, contact, workspace = get().scope) =>
    serial(async () => {
      if (workspace !== get().scope) throw new Error(t.sync.workspaceChanged);
      const previous = id ? get().promises.find((p) => p.id === id) : undefined;
      if (id && !previous) throw new Error(t.notFound);
      const p = { ...makeRecord(input, previous), ...contact };
      const wantsReminder = (p.status === 'pending' || p.status === 'overdue') && !!p.reminderAt;
      set({ warning: null });
      if (previous) await cancelReminder(previous);
      await persistRecord(p, eventFor(p.id, previous ? 'edited' : 'created'));
      await reload();
      if (wantsReminder && (!previous || p.reminderAt !== previous.reminderAt)) {
        try {
          set({ permission: await notificationPermission(true) });
        } catch {
          set({ warning: t.errors.notifications });
        }
      }
      await syncSafely();
      if (wantsReminder && p.reminderAt && Date.parse(p.reminderAt) <= Date.now())
        set({ warning: t.errors.pastReminder });
      else if (wantsReminder && !get().promises.find((x) => x.id === p.id)?.notificationId)
        set({ warning: t.errors.notifications });
      return p.id;
    }),
  changeStatus: (id, status) =>
    serial(async () => {
      const p = get().promises.find((p) => p.id === id);
      if (!p) throw new Error(t.notFound);
      await cancelReminder(p);
      await persistRecord(
        transition(p, status),
        eventFor(id, status === 'pending' ? 'restored' : status),
      );
      await reload();
      await syncSafely();
    }),
  remove: (id) =>
    serial(async () => {
      const p = get().promises.find((p) => p.id === id);
      if (p) await cancelReminder(p);
      const changes = await changesFor([{ id, record: null, events: [] }]);
      await repo().remove(id, changes?.[0]);
      if (changes) set((state) => ({ syncRevision: state.syncRevision + 1 }));
      await reload();
      await syncSafely();
    }),
  updateSettings: (patch) =>
    serial(async () => {
      const settings = { ...get().settings, ...patch };
      await guestRepo().settings(settings);
      set({ settings });
    }),
  requestPermission: () =>
    serial(async () => {
      await notificationPermission(true);
      await syncSafely();
    }),
  clear: () =>
    serial(async () => {
      for (const p of get().promises) await cancelReminder(p);
      for (const n of await notificationPort.list())
        if (n.id.startsWith('promiseping:')) await notificationPort.cancel(n.id);
      for (const uid of get().settings.cachedAccountIds ?? [])
        await (await accountRepo(uid)).clear();
      accountRepositories.clear();
      await guestRepo().clear();
      repository = guestRepo();
      await reload();
      set({ warning: null, scope: null, settings: defaultSettings, syncStatus: 'off' });
    }),
  importBackup: (raw) =>
    serial(async () => {
      const data = parseBackup(raw);
      await mergeImport(data.promises, data.events);
    }),
  exportBackup: () =>
    JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        promises: get().promises.map((p) => ({ ...p, notificationId: null })),
        events: get().events,
        settings: { ...get().settings, syncAccountId: undefined, cachedAccountIds: undefined },
      },
      null,
      2,
    ),
}));
