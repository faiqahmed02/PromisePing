import { makeRecord } from '@/features/promises/model';
import {
  compareChanges,
  localizeChange,
  prepareChange,
  syncChangeSchema,
  syncDocumentId,
} from '@/features/sync/model';
const record = {
  ...makeRecord({
    title: 'Send a refund',
    personName: 'Alex',
    promisedAt: '2026-11-01T00:00:00Z',
    dueAt: '2026-11-10T17:00:00Z',
    reminder: 'due',
    customReminderAt: '',
    notes: 'Receipt',
  }),
  contactId: 'device-id',
  contactPhone: '+12125550100',
  contactEmail: 'local@example.test',
  notificationId: 'device-notification',
};
test('uploads the promise and reminder time without linked contact details or OS identifiers', () => {
  const change = prepareChange(record.id, record, []);
  expect(change.record).toMatchObject({
    title: record.title,
    personName: record.personName,
    reminderAt: record.reminderAt,
  });
  for (const key of ['contactId', 'contactPhone', 'contactEmail', 'notificationId'])
    expect(change.record).not.toHaveProperty(key);
  expect(syncChangeSchema.safeParse({ ...change, record }).success).toBe(false);
  expect(syncDocumentId('a/b')).toBe('p-a%2Fb');
});
test('keeps local contact metadata for the same person and drops it when a remote edit changes the person', () => {
  const change = prepareChange(record.id, record, []);
  expect(localizeChange(change, record).localRecord?.contactId).toBe(record.contactId);
  const renamed = prepareChange(record.id, { ...record, personName: 'Jamie' }, [], change);
  expect(localizeChange(renamed, record).localRecord?.contactId).toBeUndefined();
  expect(localizeChange(renamed, record).localRecord?.notificationId).toBeNull();
});
test('a deletion tombstone beats an older queued edit even after a clock rollback', () => {
  const original = prepareChange(record.id, record, [], undefined, 1000);
  const deleted = prepareChange(record.id, null, [], original, 500);
  expect(compareChanges(deleted, original)).toBeGreaterThan(0);
  expect(localizeChange(deleted, record).localRecord).toBeNull();
  expect(compareChanges({ ...original, nonce: 'b' }, { ...original, nonce: 'a' })).toBeGreaterThan(
    0,
  );
});
