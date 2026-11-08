import type { Repository, Snapshot } from './repository';
import { defaultSettings } from '@/features/promises/model';
import { backupSchema } from '@/features/backup/schema';
const key = 'promiseping-v1';
export async function createRepository(): Promise<Repository> {
  let snapshot: Snapshot = { promises: [], events: [], settings: defaultSettings };
  const raw = localStorage.getItem(key);
  if (raw) {
    const data = backupSchema.parse(JSON.parse(raw));
    snapshot = {
      promises: data.promises,
      events: data.events,
      settings: data.settings ?? defaultSettings,
    };
  }
  function persist(next: Snapshot) {
    localStorage.setItem(
      key,
      JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...next }),
    );
    snapshot = next;
  }
  return {
    async load() {
      return snapshot;
    },
    async save(p, e) {
      persist({
        ...snapshot,
        promises: [...snapshot.promises.filter((x) => x.id !== p.id), p],
        events: e ? [e, ...snapshot.events] : snapshot.events,
      });
    },
    async remove(id) {
      persist({
        ...snapshot,
        promises: snapshot.promises.filter((p) => p.id !== id),
        events: snapshot.events.filter((e) => e.promiseId !== id),
      });
    },
    async settings(settings) {
      persist({ ...snapshot, settings });
    },
    async importData(promises, events) {
      persist({
        ...snapshot,
        promises: [...snapshot.promises, ...promises],
        events: [...events, ...snapshot.events],
      });
    },
    async clear() {
      persist({ promises: [], events: [], settings: defaultSettings });
    },
  };
}
