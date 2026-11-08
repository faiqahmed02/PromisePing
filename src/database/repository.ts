import { openDatabaseAsync } from 'expo-sqlite';
import { migrate } from './migrations';
import {
  PromiseRecord,
  PromiseEvent,
  Settings,
  defaultSettings,
  settingsSchema,
} from '@/features/promises/model';
export type Snapshot = { promises: PromiseRecord[]; events: PromiseEvent[]; settings: Settings };
export interface Repository {
  load(): Promise<Snapshot>;
  save(p: PromiseRecord, event?: PromiseEvent): Promise<void>;
  remove(id: string): Promise<void>;
  settings(s: Settings): Promise<void>;
  importData(promises: PromiseRecord[], events: PromiseEvent[]): Promise<void>;
  clear(): Promise<void>;
}
const columns = [
  'id',
  'title',
  'personName',
  'contactId',
  'contactPhone',
  'contactEmail',
  'promisedAt',
  'dueAt',
  'notes',
  'status',
  'reminderAt',
  'notificationId',
  'completedAt',
  'createdAt',
  'updatedAt',
] as const;
export async function createRepository(): Promise<Repository> {
  const db = await openDatabaseAsync('promiseping.db');
  await migrate(db);
  const saveRecord = async (p: PromiseRecord) => {
    await db.runAsync(
      `INSERT OR REPLACE INTO promises (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`,
      columns.map((k) => p[k] ?? null),
    );
  };
  // UPSERT instead of REPLACE: REPLACE would cascade-delete the timeline.
  const upsert = async (p: PromiseRecord) => {
    await db.runAsync(
      `INSERT INTO promises (${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')}) ON CONFLICT(id) DO UPDATE SET ${columns
        .filter((k) => k !== 'id')
        .map((k) => `${k}=excluded.${k}`)
        .join(',')}`,
      columns.map((k) => p[k] ?? null),
    );
  };
  const event = async (e: PromiseEvent) => {
    await db.runAsync(
      'INSERT OR IGNORE INTO events (id,promiseId,type,at,detail) VALUES (?,?,?,?,?)',
      e.id,
      e.promiseId,
      e.type,
      e.at,
      e.detail ?? null,
    );
  };
  return {
    async load() {
      const promises = await db.getAllAsync<PromiseRecord>(
        'SELECT * FROM promises ORDER BY dueAt ASC',
      );
      const events = await db.getAllAsync<PromiseEvent>('SELECT * FROM events ORDER BY at DESC');
      const row = await db.getFirstAsync<{ value: string }>(
        'SELECT value FROM settings WHERE id=1',
      );
      return {
        promises,
        events,
        settings: row ? settingsSchema.parse(JSON.parse(row.value)) : defaultSettings,
      };
    },
    async save(p, e) {
      await db.withTransactionAsync(async () => {
        await upsert(p);
        if (e) await event(e);
      });
    },
    async remove(id) {
      await db.runAsync('DELETE FROM promises WHERE id=?', id);
    },
    async settings(s) {
      await db.runAsync('INSERT OR REPLACE INTO settings(id,value) VALUES(1,?)', JSON.stringify(s));
    },
    async importData(promises, events) {
      await db.withTransactionAsync(async () => {
        for (const p of promises) await saveRecord(p);
        for (const e of events) await event(e);
      });
    },
    async clear() {
      await db.withTransactionAsync(async () => {
        await db.execAsync('DELETE FROM events; DELETE FROM promises; DELETE FROM settings;');
      });
    },
  };
}
