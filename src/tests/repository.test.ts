import { prepareChange } from '@/features/sync/model';
import { DatabaseSync } from 'node:sqlite';
import { openDatabaseAsync } from 'expo-sqlite';
import { createRepository } from '@/database/repository';
import { migrate } from '@/database/migrations';
import { makeRecord, defaultSettings, newId, transition } from '@/features/promises/model';
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
function adapter() {
  const db = new DatabaseSync(':memory:');
  return {
    raw: db,
    execAsync: async (sql: string) => {
      db.exec(sql);
    },
    getFirstAsync: async (sql: string, ...params: any[]) => db.prepare(sql).get(...params) ?? null,
    getAllAsync: async (sql: string, ...params: any[]) => db.prepare(sql).all(...params),
    runAsync: async (sql: string, ...params: any[]) =>
      db.prepare(sql).run(...(Array.isArray(params[0]) ? params[0] : params)),
    withTransactionAsync: async (fn: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await fn();
        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
const record = () =>
  makeRecord({
    title: 'Refund',
    personName: 'Alex',
    promisedAt: '2026-11-01T00:00:00Z',
    dueAt: '2026-11-10T17:00:00Z',
    notes: '',
    reminder: 'none',
    customReminderAt: '',
  });
test('migrates once, persists edits and settings across repository reopening, cascades delete', async () => {
  const db = adapter();
  jest.mocked(openDatabaseAsync).mockResolvedValue(db as any);
  const repo = await createRepository();
  const p = record();
  await repo.save(p, { id: newId(), promiseId: p.id, type: 'created', at: p.createdAt });
  await repo.save(
    { ...p, title: 'Updated' },
    { id: newId(), promiseId: p.id, type: 'edited', at: p.updatedAt },
  );
  await repo.settings({ ...defaultSettings, onboarding: true });
  const reopened = await createRepository();
  let data = await reopened.load();
  expect(data.promises[0].title).toBe('Updated');
  expect(data.events).toHaveLength(2);
  expect(data.settings.onboarding).toBe(true);
  await reopened.save(transition(data.promises[0], 'completed'));
  expect((await reopened.load()).promises[0].status).toBe('completed');
  await reopened.remove(p.id);
  data = await reopened.load();
  expect(data.events).toHaveLength(0);
  expect(data.promises).toHaveLength(0);
  db.raw.close();
});
test('rolls back a failed import and permanently clears all tables', async () => {
  const db = adapter();
  jest.mocked(openDatabaseAsync).mockResolvedValue(db as any);
  const repo = await createRepository();
  await expect(
    repo.importData(
      [record()],
      [{ id: newId(), promiseId: 'missing', type: 'created', at: new Date().toISOString() }],
    ),
  ).rejects.toThrow();
  expect((await repo.load()).promises).toHaveLength(0);
  await repo.save(record());
  await repo.settings({ ...defaultSettings, onboarding: true });
  await repo.clear();
  expect(await repo.load()).toEqual({ promises: [], events: [], settings: defaultSettings });
  db.raw.close();
});
test('refuses a future migration version without overwriting data', async () => {
  const db = adapter();
  db.raw.exec('PRAGMA user_version = 3');
  await expect(migrate(db as any)).rejects.toThrow('newer');
  db.raw.close();
});

test('persists an outbox entry in the same SQLite transaction and acknowledges it without losing history', async () => {
  const db = adapter();
  jest.mocked(openDatabaseAsync).mockResolvedValue(db as any);
  const repo = await createRepository('account-one');
  const p = record();
  const e = { id: newId(), promiseId: p.id, type: 'created' as const, at: p.createdAt };
  const queued = prepareChange(p.id, p, [e]);
  await repo.save(p, e, queued);
  const reopened = await createRepository('account-one');
  expect(jest.mocked(openDatabaseAsync)).toHaveBeenCalledWith('promiseping-account-account-one.db');
  expect(await reopened.sync?.entries()).toEqual([{ change: queued, queued: true }]);
  await reopened.sync?.apply([], [p.id]);
  expect(await reopened.sync?.entries()).toEqual([{ change: queued, queued: false }]);
  expect((await reopened.load()).events).toHaveLength(1);
  const tombstone = prepareChange(p.id, null, [], queued);
  await reopened.remove(p.id, tombstone);
  expect(await reopened.sync?.entries()).toEqual([{ change: tombstone, queued: true }]);
  expect((await reopened.load()).promises).toHaveLength(0);
  db.raw.close();
});
