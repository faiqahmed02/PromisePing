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
let repository: Repository | undefined;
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
  initialize(): Promise<void>;
  refresh(): Promise<void>;
  dismissWarning(): void;
  save(
    input: PromiseInput,
    id?: string,
    contact?: Partial<Pick<PromiseRecord, 'contactId' | 'contactPhone' | 'contactEmail'>>,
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
  useAppStore.setState({ ...data, now: Date.now() });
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
  initialize: () =>
    serial(async () => {
      try {
        set({ error: null });
        repository = await createRepository();
        await reload();
        set({ ready: true });
        await syncSafely();
      } catch {
        set({ error: t.errors.load, ready: false });
      }
    }),
  refresh: () =>
    serial(async () => {
      set({ now: Date.now() });
      if (repository) await syncSafely();
    }),
  dismissWarning: () => set({ warning: null }),
  save: (input, id, contact) =>
    serial(async () => {
      const previous = id ? get().promises.find((p) => p.id === id) : undefined;
      if (id && !previous) throw new Error(t.notFound);
      const p = { ...makeRecord(input, previous), ...contact };
      const wantsReminder = (p.status === 'pending' || p.status === 'overdue') && !!p.reminderAt;
      set({ warning: null });
      if (previous) await cancelReminder(previous);
      await repo().save(p, eventFor(p.id, previous ? 'edited' : 'created'));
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
      await repo().save(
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
      await repo().remove(id);
      await reload();
      await syncSafely();
    }),
  updateSettings: (patch) =>
    serial(async () => {
      const settings = { ...get().settings, ...patch };
      await repo().settings(settings);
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
      await repo().clear();
      await reload();
      set({ warning: null });
    }),
  importBackup: (raw) =>
    serial(async () => {
      const data = parseBackup(raw);
      const existing = new Set(get().promises.map((p) => p.id));
      const promises = data.promises
        .filter((p) => !existing.has(p.id))
        .map((p) => ({ ...p, notificationId: null }));
      const ids = new Set(promises.map((p) => p.id));
      const existingEvents = new Set(get().events.map((e) => e.id));
      const events = data.events.filter((e) => ids.has(e.promiseId) && !existingEvents.has(e.id));
      await repo().importData(promises, [
        ...events,
        ...promises.map((p) => eventFor(p.id, 'imported')),
      ]);
      await reload();
      await syncSafely();
    }),
  exportBackup: () =>
    JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        promises: get().promises.map((p) => ({ ...p, notificationId: null })),
        events: get().events,
        settings: get().settings,
      },
      null,
      2,
    ),
}));
