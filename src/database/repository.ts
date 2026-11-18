import {
  cacheName,
  syncChangeSchema,
  type SyncChange,
  type SyncEntry,
  type IncomingChange,
} from '@/features/sync/model';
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
  save(p: PromiseRecord, event?: PromiseEvent, change?: SyncChange): Promise<void>;
  remove(id: string, change?: SyncChange): Promise<void>;
  settings(s: Settings): Promise<void>;
  importData(
    promises: PromiseRecord[],
    events: PromiseEvent[],
    changes?: SyncChange[],
  ): Promise<void>;
  clear(): Promise<void>;
  sync?: {
    entries(): Promise<SyncEntry[]>;
    apply(incoming: IncomingChange[], acknowledged: string[]): Promise<void>;
  };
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
export async function createRepository(scope?: string): Promise<Repository> {
  const db = await openDatabaseAsync(`${cacheName(scope)}.db`);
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
  const putChange = async (change: SyncChange, queued: boolean) => {
    await db.runAsync(
      'INSERT OR REPLACE INTO sync_changes (id,payload,queued) VALUES (?,?,?)',
      change.id,
      JSON.stringify(change),
      queued ? 1 : 0,
    );
  };
  return {
    sync: {
      async entries() {
        const rows = await db.getAllAsync<{ payload: string; queued: number }>(
          'SELECT payload,queued FROM sync_changes',
        );
        return rows.map((row) => ({
          change: syncChangeSchema.parse(JSON.parse(row.payload)),
          queued: row.queued === 1,
        }));
      },
      async apply(incoming, acknowledged) {
        await db.withTransactionAsync(async () => {
          for (const id of acknowledged)
            await db.runAsync('UPDATE sync_changes SET queued=0 WHERE id=?', id);
          for (const { change, localRecord } of incoming) {
            if (localRecord) {
              await upsert(localRecord);
              for (const e of change.events) await event(e);
            } else await db.runAsync('DELETE FROM promises WHERE id=?', change.id);
            await putChange(change, false);
          }
        });
      },
    },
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
    async save(p, e, change) {
      await db.withTransactionAsync(async () => {
        await upsert(p);
        if (e) await event(e);
        if (change) await putChange(change, true);
      });
    },
    async remove(id, change) {
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM promises WHERE id=?', id);
        if (change) await putChange(change, true);
      });
    },
    async settings(s) {
      await db.runAsync('INSERT OR REPLACE INTO settings(id,value) VALUES(1,?)', JSON.stringify(s));
    },
    async importData(promises, events, changes) {
      await db.withTransactionAsync(async () => {
        for (const p of promises) await saveRecord(p);
        for (const e of events) await event(e);
        for (const change of changes ?? []) await putChange(change, true);
      });
    },
    async clear() {
      await db.withTransactionAsync(async () => {
        await db.execAsync(
          'DELETE FROM events; DELETE FROM promises; DELETE FROM settings; DELETE FROM sync_changes;',
        );
      });
    },
  };
}
