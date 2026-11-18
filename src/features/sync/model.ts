import { z } from 'zod';
import {
  eventSchema,
  newId,
  recordSchema,
  type PromiseEvent,
  type PromiseRecord,
} from '@/features/promises/model';
export const timelineLimit = 250;
export const syncChangeSchema = z
  .object({
    version: z.literal(1),
    id: z.string().min(1).max(100),
    clock: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    nonce: z.string().min(1).max(100),
    record: recordSchema.nullable(),
    events: z.array(eventSchema).max(timelineLimit),
  })
  .strict()
  .superRefine((change, ctx) => {
    const invalid = change.record
      ? change.record.id !== change.id ||
        ['contactId', 'contactPhone', 'contactEmail', 'notificationId'].some(
          (key) => key in change.record!,
        )
      : change.events.length > 0;
    if (invalid || change.events.some((event) => event.promiseId !== change.id))
      ctx.addIssue({ code: 'custom', message: 'Invalid sync payload' });
  });
export type SyncChange = z.infer<typeof syncChangeSchema>;
export type SyncEntry = { change: SyncChange; queued: boolean };
export type IncomingChange = { change: SyncChange; localRecord: PromiseRecord | null };
export function compareChanges(a: SyncChange, b: SyncChange) {
  return a.clock - b.clock || (a.nonce === b.nonce ? 0 : a.nonce > b.nonce ? 1 : -1);
}
export function prepareChange(
  id: string,
  record: PromiseRecord | null,
  events: PromiseEvent[],
  previous?: SyncChange,
  now = Date.now(),
): SyncChange {
  let clean: PromiseRecord | null = null;
  if (record) {
    const {
      contactId: _id,
      contactPhone: _phone,
      contactEmail: _email,
      notificationId: _notification,
      ...fields
    } = record;
    clean = Object.fromEntries(
      Object.entries(fields).filter(([, value]) => value !== undefined),
    ) as PromiseRecord;
  }
  return syncChangeSchema.parse({
    version: 1,
    id,
    clock: Math.max(now, (previous?.clock ?? 0) + 1),
    nonce: newId(),
    record: clean,
    events: clean
      ? events
          .filter((event) => event.promiseId === id)
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, timelineLimit)
      : [],
  });
}
export function localizeChange(change: SyncChange, existing?: PromiseRecord): IncomingChange {
  const localRecord = change.record
    ? {
        ...change.record,
        notificationId: null,
        ...(existing?.personName === change.record.personName
          ? {
              contactId: existing.contactId ?? null,
              contactPhone: existing.contactPhone ?? null,
              contactEmail: existing.contactEmail ?? null,
            }
          : {}),
      }
    : null;
  return { change, localRecord };
}
export const syncDocumentId = (id: string) => `p-${encodeURIComponent(id)}`;
export const cacheName = (scope?: string) =>
  scope ? `promiseping-account-${encodeURIComponent(scope)}` : 'promiseping';
