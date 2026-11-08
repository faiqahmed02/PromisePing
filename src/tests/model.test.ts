import {
  makeRecord,
  inputSchema,
  statusOf,
  transition,
  reminderFor,
  PromiseInput,
} from '@/features/promises/model';
import { generateMessage } from '@/features/templates/generate';
const input: PromiseInput = {
  title: 'Send my refund',
  personName: 'Alex',
  promisedAt: '2026-11-01T00:00:00.000Z',
  dueAt: '2026-11-10T17:00:00.000Z',
  notes: 'Receipt attached',
  reminder: 'due',
  customReminderAt: '',
};
describe('promise lifecycle', () => {
  test('creates a trimmed, persistent record with UTC dates', () => {
    const p = makeRecord({ ...input, title: ' Send my refund ' });
    expect(p.title).toBe(input.title);
    expect(p.id).toBeTruthy();
    expect(p.status).toBe('pending');
    expect(p.reminderAt).toBe(input.dueAt);
  });
  test('edits without changing identity or creation date', () => {
    const p = makeRecord(input);
    const updated = makeRecord({ ...input, title: 'A revised refund' }, p);
    expect(updated.id).toBe(p.id);
    expect(updated.createdAt).toBe(p.createdAt);
    expect(updated.title).toBe('A revised refund');
    expect(updated.notificationId).toBeNull();
  });
  test('completion and cancellation clear notifications; restore clears completion', () => {
    const p = { ...makeRecord(input), notificationId: 'old' };
    const complete = transition(p, 'completed');
    expect(complete.completedAt).toBeTruthy();
    expect(complete.notificationId).toBeNull();
    expect(transition(p, 'cancelled').notificationId).toBeNull();
    expect(transition(complete, 'pending').completedAt).toBeNull();
  });
  test('derives overdue at the deadline boundary, keeping terminal states', () => {
    const p = makeRecord(input);
    const due = Date.parse(p.dueAt);
    expect(statusOf(p, due)).toBe('pending');
    expect(statusOf(p, due + 1)).toBe('overdue');
    expect(statusOf({ ...p, status: 'overdue' }, due - 1)).toBe('pending');
    expect(statusOf({ ...p, status: 'completed' }, due + 1)).toBe('completed');
    expect(statusOf({ ...p, status: 'cancelled' }, due + 1)).toBe('cancelled');
  });
  test('validates required fields, title length and date order', () => {
    expect(inputSchema.safeParse({ ...input, title: ' ' }).success).toBe(false);
    expect(inputSchema.safeParse({ ...input, personName: '' }).success).toBe(false);
    expect(inputSchema.safeParse({ ...input, title: 'a'.repeat(201) }).success).toBe(false);
    expect(inputSchema.safeParse({ ...input, dueAt: '2026-10-01T00:00:00Z' }).success).toBe(false);
    expect(inputSchema.safeParse({ ...input, dueAt: 'bad' }).success).toBe(false);
  });
  test('rejects custom reminders in the past or after the deadline', () => {
    expect(
      inputSchema.safeParse({
        ...input,
        reminder: 'custom',
        customReminderAt: '2020-01-01T00:00:00Z',
      }).success,
    ).toBe(false);
    expect(
      inputSchema.safeParse({
        ...input,
        reminder: 'custom',
        customReminderAt: '2099-01-01T00:00:00Z',
      }).success,
    ).toBe(false);
  });
  test('reminder choices include no reminder and custom', () => {
    expect(reminderFor(input.dueAt, 'none')).toBeNull();
    expect(reminderFor(input.dueAt, 'custom', input.dueAt)).toBe(input.dueAt);
    expect(new Date(reminderFor(input.dueAt, 'dayBefore')!).getDate()).toBe(
      new Date(input.dueAt).getDate() - 1,
    );
  });
  test.each(['friendly', 'polite', 'professional', 'direct'] as const)(
    'generates the %s template with safe literal substitutions',
    (tone) => {
      const p = makeRecord({ ...input, personName: 'Alex $& {promise}' });
      const result = generateMessage(p, tone, 'en-GB');
      expect(result).toContain(p.personName);
      expect(result).toContain(p.title);
      expect(result).not.toContain('{dueDate}');
    },
  );
});
