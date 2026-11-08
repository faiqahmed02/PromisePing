import { makeRecord, inputSchema } from '@/features/promises/model';
import { snoozeInput } from '@/features/promises/snooze';
const now = Date.parse('2026-11-08T12:00:00Z');
const input = {
  title: 'Send a document',
  personName: 'Alex',
  promisedAt: '2026-10-01T00:00:00Z',
  dueAt: '2026-11-01T12:00:00Z',
  notes: 'Keep this note',
  reminder: 'due' as const,
  customReminderAt: '',
};
test('snoozes an overdue deadline to tomorrow and moves its reminder with it', () => {
  const next = snoozeInput(makeRecord(input), now);
  expect(next.dueAt).toBe('2026-11-09T12:00:00.000Z');
  expect(next.reminder).toBe('due');
  expect(next.notes).toBe(input.notes);
  expect(inputSchema.safeParse(next).success).toBe(true);
});
test('moves a future deadline by a calendar day and respects disabled reminders', () => {
  const next = snoozeInput(
    makeRecord({ ...input, dueAt: '2026-11-20T12:00:00Z', reminder: 'none' }),
    now,
  );
  expect(next.dueAt).toBe('2026-11-21T12:00:00.000Z');
  expect(next.reminder).toBe('none');
});
