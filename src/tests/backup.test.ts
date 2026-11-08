import { makeRecord, defaultSettings, newId } from '@/features/promises/model';
import { parseBackup } from '@/features/backup/schema';
const record = makeRecord({
  title: 'Refund',
  personName: 'Alex',
  promisedAt: '2026-11-01T00:00:00Z',
  dueAt: '2026-11-10T17:00:00Z',
  notes: '',
  reminder: 'none',
  customReminderAt: '',
});
const backup = {
  version: 1,
  exportedAt: new Date().toISOString(),
  promises: [record],
  events: [{ id: newId(), promiseId: record.id, type: 'created', at: new Date().toISOString() }],
  settings: defaultSettings,
};
test('round-trips a valid backup', () =>
  expect(parseBackup(JSON.stringify(backup)).promises[0]).toEqual(record));
test('rejects malformed, unsupported, duplicate and orphaned records', () => {
  for (const value of [
    {},
    { ...backup, version: 2 },
    { ...backup, promises: [record, record] },
    { ...backup, promises: [] },
    { ...backup, promises: [{ ...record, dueAt: 'not a date' }] },
    { ...backup, promises: [{ ...record, status: 'unknown' }] },
    { ...backup, events: [...backup.events, ...backup.events] },
    { ...backup, extra: 'unexpected' },
  ])
    expect(() => parseBackup(JSON.stringify(value))).toThrow();
  expect(() => parseBackup('{invalid')).toThrow();
});
test('rejects oversized input', () => expect(() => parseBackup(' '.repeat(20_000_001))).toThrow());
