import type { PromiseRecord } from '@/features/promises/model';
export const notificationIdentifier = (id: string) => `promiseping:${id}`;
export const reminderSignature = (p: PromiseRecord) =>
  JSON.stringify([p.reminderAt, p.dueAt, p.title, p.personName]);
export function shouldSchedule(p: PromiseRecord, now = Date.now()) {
  return (
    (p.status === 'pending' || p.status === 'overdue') &&
    !!p.reminderAt &&
    Date.parse(p.reminderAt) > now
  );
}
export interface NotificationPort {
  list(): Promise<{ id: string; signature?: string }[]>;
  cancel(id: string): Promise<void>;
  schedule(p: PromiseRecord): Promise<string>;
}
// Stable identifiers make reconciliation recover from app termination between OS and DB writes.
export async function reconcileReminders(
  records: PromiseRecord[],
  port: NotificationPort,
  allowed: boolean,
  now = Date.now(),
  limit = 60,
) {
  const wanted = new Map(
    records
      .filter((p) => allowed && shouldSchedule(p, now))
      .sort((a, b) => Date.parse(a.reminderAt!) - Date.parse(b.reminderAt!))
      .slice(0, limit)
      .map((p) => [notificationIdentifier(p.id), p]),
  );
  const scheduled = await port.list();
  const kept = new Set<string>();
  for (const item of scheduled) {
    if (!item.id.startsWith('promiseping:')) continue;
    const p = wanted.get(item.id);
    if (!p || item.signature !== reminderSignature(p)) await port.cancel(item.id);
    else kept.add(item.id);
  }
  const ids = new Map<string, string>();
  for (const [id, p] of wanted) ids.set(p.id, kept.has(id) ? id : await port.schedule(p));
  return ids;
}
