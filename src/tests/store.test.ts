import { useAppStore } from '@/store/useAppStore';
import { createRepository, Repository, Snapshot } from '@/database/repository';
import { defaultSettings, PromiseInput } from '@/features/promises/model';
import { notificationPermission, notificationPort } from '@/features/reminders/service';
jest.mock('@/database/repository', () => ({ createRepository: jest.fn() }));
jest.mock('@/features/reminders/service', () => ({
  notificationPermission: jest.fn(async () => 'granted'),
  notificationPort: {
    list: jest.fn(async () => []),
    cancel: jest.fn(async () => {}),
    schedule: jest.fn(async (p) => `promiseping:${p.id}`),
  },
}));
const input: PromiseInput = {
  title: 'A refund',
  personName: 'Alex',
  promisedAt: '2026-01-01T00:00:00Z',
  dueAt: '2099-01-10T17:00:00Z',
  notes: '',
  reminder: 'due',
  customReminderAt: '',
};
let data: Snapshot;
let repository: Repository;
beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(notificationPermission).mockResolvedValue('granted');
  jest.mocked(notificationPort.schedule).mockImplementation(async (p) => `promiseping:${p.id}`);
  data = { promises: [], events: [], settings: defaultSettings };
  repository = {
    load: jest.fn(async () => data),
    save: jest.fn(async (p, e) => {
      data = {
        ...data,
        promises: [...data.promises.filter((x) => x.id !== p.id), p],
        events: e ? [...data.events, e] : data.events,
      };
    }),
    remove: jest.fn(async (id) => {
      data = {
        ...data,
        promises: data.promises.filter((p) => p.id !== id),
        events: data.events.filter((e) => e.promiseId !== id),
      };
    }),
    settings: jest.fn(async (settings) => {
      data = { ...data, settings };
    }),
    importData: jest.fn(async (promises, events) => {
      data = {
        ...data,
        promises: [...data.promises, ...promises],
        events: [...data.events, ...events],
      };
    }),
    clear: jest.fn(async () => {
      data = { promises: [], events: [], settings: defaultSettings };
    }),
  };
  jest.mocked(createRepository).mockResolvedValue(repository);
  useAppStore.setState({ promises: [], events: [], warning: null, ready: false });
  await useAppStore.getState().initialize();
});
test('creates, edits, completes, restores, cancels and deletes while coordinating reminders', async () => {
  let state = useAppStore.getState;
  const id = await state().save(input);
  expect(state().promises[0].notificationId).toBe(`promiseping:${id}`);
  await state().save({ ...input, title: 'Updated refund' }, id);
  expect(state().promises[0].title).toBe('Updated refund');
  await state().changeStatus(id, 'completed');
  expect(state().promises[0].notificationId).toBeNull();
  expect(notificationPort.cancel).toHaveBeenCalledWith(`promiseping:${id}`);
  await state().changeStatus(id, 'pending');
  expect(state().promises[0].notificationId).toBeTruthy();
  await state().changeStatus(id, 'cancelled');
  expect(state().promises[0].notificationId).toBeNull();
  expect(state().events.map((e) => e.type)).toEqual([
    'created',
    'edited',
    'completed',
    'restored',
    'cancelled',
  ]);
  await state().remove(id);
  expect(state().promises).toHaveLength(0);
  expect(state().events).toHaveLength(0);
});
test('denied permission and OS scheduling failure preserve the saved promise and show a warning', async () => {
  jest.mocked(notificationPermission).mockResolvedValue('denied');
  await useAppStore.getState().save(input);
  expect(useAppStore.getState().promises).toHaveLength(1);
  expect(useAppStore.getState().warning).toBeTruthy();
  jest.mocked(notificationPermission).mockResolvedValue('granted');
  jest.mocked(notificationPort.schedule).mockRejectedValue(new Error('OS failure'));
  await useAppStore.getState().save({ ...input, title: 'Another' });
  expect(useAppStore.getState().promises).toHaveLength(2);
  expect(useAppStore.getState().warning).toBeTruthy();
});
test('imports backups idempotently without overwriting local changes', async () => {
  const id = await useAppStore.getState().save(input);
  const backup = useAppStore.getState().exportBackup();
  await useAppStore.getState().save({ ...input, title: 'Local change' }, id);
  await useAppStore.getState().importBackup(backup);
  expect(useAppStore.getState().promises).toHaveLength(1);
  expect(useAppStore.getState().promises[0].title).toBe('Local change');
  await useAppStore.getState().clear();
  await useAppStore.getState().importBackup(backup);
  expect(useAppStore.getState().promises).toHaveLength(1);
  expect(useAppStore.getState().promises[0].notificationId).toBe(`promiseping:${id}`);
});
test('serializes concurrent creations so neither record is lost', async () => {
  await Promise.all([
    useAppStore.getState().save(input),
    useAppStore.getState().save({ ...input, title: 'Second' }),
  ]);
  expect(useAppStore.getState().promises).toHaveLength(2);
});

test('editing a completed promise never prompts for a reminder or reports scheduling failure', async () => {
  const id = await useAppStore.getState().save(input);
  await useAppStore.getState().changeStatus(id, 'completed');
  jest.mocked(notificationPermission).mockClear();
  await useAppStore.getState().save({ ...input, dueAt: '2099-01-11T17:00:00Z' }, id);
  expect(notificationPermission).not.toHaveBeenCalledWith(true);
  expect(useAppStore.getState().promises[0].notificationId).toBeNull();
  expect(useAppStore.getState().warning).toBeNull();
});

test('keeps guest and account workspaces separate and rejects saves from a stale form', async () => {
  const state = useAppStore.getState;
  const guestId = await state().save({ ...input, title: 'Guest promise', reminder: 'none' });
  let account: Snapshot = { promises: [], events: [], settings: defaultSettings };
  jest.mocked(createRepository).mockResolvedValueOnce({
    ...repository,
    load: async () => account,
    save: async (p, e) => {
      account = {
        ...account,
        promises: [...account.promises.filter((item) => item.id !== p.id), p],
        events: e ? [...account.events, e] : account.events,
      };
    },
    importData: async (promises, events) => {
      account = {
        ...account,
        promises: [...account.promises, ...promises],
        events: [...account.events, ...events],
      };
    },
  });
  await state().setSyncAccount('account-one');
  await state().selectWorkspace('other-account');
  expect(state().scope).toBeNull();
  await state().selectWorkspace('account-one');
  expect(state().promises).toHaveLength(0);
  await expect(state().save(input, undefined, undefined, null)).rejects.toThrow(
    'workspace changed',
  );
  await state().copyGuestPromises();
  await state().copyGuestPromises();
  expect(state().promises.map((p) => p.id)).toEqual([guestId]);
  await state().save({ ...input, title: 'Account promise', reminder: 'none' });
  expect(state().promises).toHaveLength(2);
  await state().setSyncAccount(undefined);
  expect(state().scope).toBeNull();
  expect(state().promises.map((p) => p.title)).toEqual(['Guest promise']);
});
