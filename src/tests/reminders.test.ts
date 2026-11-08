import { makeRecord, PromiseInput } from '@/features/promises/model';
import {
  NotificationPort,
  notificationIdentifier,
  reconcileReminders,
  reminderSignature,
  shouldSchedule,
} from '@/features/reminders/policy';
const now = Date.parse('2026-11-08T12:00:00Z');
const input: PromiseInput = {
  title: 'Send refund',
  personName: 'Alex',
  promisedAt: '2026-11-01T00:00:00Z',
  dueAt: '2026-11-10T17:00:00Z',
  notes: '',
  reminder: 'due',
  customReminderAt: '',
};
function port(items: { id: string; signature?: string }[] = []) {
  return {
    list: jest.fn(async () => items),
    cancel: jest.fn(async () => {}),
    schedule: jest.fn(async (p) => notificationIdentifier(p.id)),
  } satisfies NotificationPort;
}
test('only future reminders for active promises are scheduled', () => {
  const p = makeRecord(input);
  expect(shouldSchedule(p, now)).toBe(true);
  expect(shouldSchedule({ ...p, status: 'completed' }, now)).toBe(false);
  expect(shouldSchedule({ ...p, status: 'cancelled' }, now)).toBe(false);
  expect(shouldSchedule({ ...p, reminderAt: new Date(now).toISOString() }, now)).toBe(false);
  expect(shouldSchedule({ ...p, reminderAt: null }, now)).toBe(false);
});
test('schedules once and preserves a matching OS reminder', async () => {
  const p = makeRecord(input);
  const first = port();
  const ids = await reconcileReminders([p], first, true, now);
  expect(ids.get(p.id)).toBe(notificationIdentifier(p.id));
  expect(first.schedule).toHaveBeenCalledTimes(1);
  const second = port([{ id: notificationIdentifier(p.id), signature: reminderSignature(p) }]);
  await reconcileReminders([p], second, true, now);
  expect(second.schedule).not.toHaveBeenCalled();
  expect(second.cancel).not.toHaveBeenCalled();
});
test('cancels obsolete reminders for edits, completed, deleted and denied permission', async () => {
  const p = makeRecord(input);
  const id = notificationIdentifier(p.id);
  const edited = port([{ id, signature: 'old' }]);
  await reconcileReminders([p], edited, true, now);
  expect(edited.cancel).toHaveBeenCalledWith(id);
  expect(edited.schedule).toHaveBeenCalledTimes(1);
  for (const [records, allowed] of [
    [[{ ...p, status: 'completed' as const }], true],
    [[], true],
    [[p], false],
  ] as const) {
    const os = port([{ id, signature: reminderSignature(p) }]);
    await reconcileReminders([...records], os, allowed, now);
    expect(os.cancel).toHaveBeenCalledWith(id);
    expect(os.schedule).not.toHaveBeenCalled();
  }
});
test('recovers orphaned reminders without touching another namespace', async () => {
  const os = port([{ id: 'promiseping:orphan' }, { id: 'other-app' }]);
  await reconcileReminders([], os, true, now);
  expect(os.cancel).toHaveBeenCalledTimes(1);
  expect(os.cancel).toHaveBeenCalledWith('promiseping:orphan');
});
test('reserves capacity for the nearest reminders', async () => {
  const records = Array.from({ length: 300 }, (_, i) => ({ ...makeRecord(input), id: `p${i}` }));
  const os = port();
  await reconcileReminders(records, os, true, now, 60);
  expect(os.schedule).toHaveBeenCalledTimes(60);
});
test('propagates OS errors for visible warning and retry', async () => {
  const os = port();
  os.schedule.mockRejectedValue(new Error('OS denied'));
  await expect(reconcileReminders([makeRecord(input)], os, true, now)).rejects.toThrow('OS denied');
});
