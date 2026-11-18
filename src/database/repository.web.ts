import { z } from 'zod';
import type { Repository, Snapshot } from './repository';
import { defaultSettings } from '@/features/promises/model';
import { backupSchema } from '@/features/backup/schema';
import {
  cacheName,
  syncChangeSchema,
  type SyncChange,
  type SyncEntry,
} from '@/features/sync/model';
type WebSnapshot = Snapshot & { changes: SyncEntry[] };
const entriesSchema = z.array(z.object({ change: syncChangeSchema, queued: z.boolean() }));
export async function createRepository(scope?: string): Promise<Repository> {
  const key = `${cacheName(scope)}-v1`;
  const empty = (): WebSnapshot => ({
    promises: [],
    events: [],
    settings: defaultSettings,
    changes: [],
  });
  let snapshot = empty();
  const raw = localStorage.getItem(key);
  if (raw) {
    const { changes, ...payload } = JSON.parse(raw);
    const data = backupSchema.parse(payload);
    snapshot = {
      promises: data.promises,
      events: data.events,
      settings: data.settings ?? defaultSettings,
      changes: changes ? entriesSchema.parse(changes) : [],
    };
  }
  function persist(next: WebSnapshot) {
    localStorage.setItem(
      key,
      JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...next }),
    );
    snapshot = next;
  }
  function queue(changes: SyncChange[] = []) {
    const next = new Map(snapshot.changes.map((entry) => [entry.change.id, entry]));
    for (const change of changes) next.set(change.id, { change, queued: true });
    return [...next.values()];
  }
  return {
    sync: {
      async entries() {
        return snapshot.changes;
      },
      async apply(incoming, acknowledged) {
        const promises = new Map(snapshot.promises.map((p) => [p.id, p]));
        const events = new Map(snapshot.events.map((e) => [e.id, e]));
        const changes = new Map(snapshot.changes.map((entry) => [entry.change.id, entry]));
        for (const id of acknowledged) {
          const entry = changes.get(id);
          if (entry) changes.set(id, { ...entry, queued: false });
        }
        for (const { change, localRecord } of incoming) {
          if (localRecord) {
            promises.set(change.id, localRecord);
            for (const e of change.events) if (!events.has(e.id)) events.set(e.id, e);
          } else {
            promises.delete(change.id);
            for (const e of events.values()) if (e.promiseId === change.id) events.delete(e.id);
          }
          changes.set(change.id, { change, queued: false });
        }
        persist({
          ...snapshot,
          promises: [...promises.values()],
          events: [...events.values()],
          changes: [...changes.values()],
        });
      },
    },
    async load() {
      const { changes: _changes, ...data } = snapshot;
      return data;
    },
    async save(p, e, change) {
      persist({
        ...snapshot,
        promises: [...snapshot.promises.filter((x) => x.id !== p.id), p],
        events: e ? [e, ...snapshot.events] : snapshot.events,
        changes: queue(change ? [change] : []),
      });
    },
    async remove(id, change) {
      persist({
        ...snapshot,
        promises: snapshot.promises.filter((p) => p.id !== id),
        events: snapshot.events.filter((e) => e.promiseId !== id),
        changes: queue(change ? [change] : []),
      });
    },
    async settings(settings) {
      persist({ ...snapshot, settings });
    },
    async importData(promises, events, changes) {
      persist({
        ...snapshot,
        promises: [...snapshot.promises, ...promises],
        events: [...events, ...snapshot.events],
        changes: queue(changes),
      });
    },
    async clear() {
      persist(empty());
    },
  };
}
