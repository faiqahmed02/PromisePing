export interface MigrationDB {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}
export const schemaV1 = `
CREATE TABLE IF NOT EXISTS promises (
 id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, personName TEXT NOT NULL,
 contactId TEXT, contactPhone TEXT, contactEmail TEXT, promisedAt TEXT NOT NULL, dueAt TEXT NOT NULL,
 notes TEXT, status TEXT NOT NULL CHECK(status IN ('pending','overdue','completed','cancelled')),
 reminderAt TEXT, notificationId TEXT, completedAt TEXT, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS promises_status_due ON promises(status, dueAt);
CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY NOT NULL, promiseId TEXT NOT NULL REFERENCES promises(id) ON DELETE CASCADE, type TEXT NOT NULL, at TEXT NOT NULL, detail TEXT);
CREATE INDEX IF NOT EXISTS events_promise ON events(promiseId, at);
CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY CHECK(id = 1), value TEXT NOT NULL);
`;
export const schemaV2 = `
CREATE TABLE IF NOT EXISTS sync_changes (
 id TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL, queued INTEGER NOT NULL CHECK(queued IN (0,1))
);
CREATE INDEX IF NOT EXISTS sync_changes_queued ON sync_changes(queued);
`;
export async function migrate(db: MigrationDB) {
  await db.execAsync(
    'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;',
  );
  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if ((version?.user_version ?? 0) > 2) throw new Error('Database version is newer than this app');
  if (!version?.user_version)
    await db.withTransactionAsync(async () => {
      await db.execAsync(schemaV1);
      await db.execAsync('PRAGMA user_version = 1');
    });
  if ((version?.user_version ?? 0) < 2)
    await db.withTransactionAsync(async () => {
      await db.execAsync(schemaV2);
      await db.execAsync('PRAGMA user_version = 2');
    });
}
