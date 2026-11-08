import { PromiseInput, PromiseRecord } from './model';
// Snoozing moves the deadline by a calendar day; overdue items move to tomorrow.
// A configured reminder follows the new deadline. Opted-out reminders stay off.
export function snoozeInput(p: PromiseRecord, now = Date.now()): PromiseInput {
  const next = new Date(Math.max(Date.parse(p.dueAt), now));
  next.setDate(next.getDate() + 1);
  return {
    title: p.title,
    personName: p.personName,
    promisedAt: p.promisedAt,
    dueAt: next.toISOString(),
    notes: p.notes ?? '',
    reminder: p.reminderAt ? 'due' : 'none',
    customReminderAt: '',
  };
}
