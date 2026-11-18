import { z } from 'zod';
import { t } from '@/locales';
export const statuses = ['pending', 'overdue', 'completed', 'cancelled'] as const;
export const tones = ['friendly', 'polite', 'professional', 'direct'] as const;
export const reminderOptions = ['due', 'dayBefore', 'threeBefore', 'custom', 'none'] as const;
export type Tone = (typeof tones)[number];
export type ReminderOption = (typeof reminderOptions)[number];
export type PromiseStatus = (typeof statuses)[number];
const timestamp = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());
export const recordSchema = z
  .object({
    id: z.string().min(1).max(100),
    title: z.string().trim().min(1).max(200),
    personName: z.string().trim().min(1).max(100),
    contactId: z.string().max(200).nullable().optional(),
    contactPhone: z.string().max(100).nullable().optional(),
    contactEmail: z.string().max(320).nullable().optional(),
    promisedAt: timestamp,
    dueAt: timestamp,
    notes: z.string().max(4000).nullable().optional(),
    status: z.enum(statuses),
    reminderAt: timestamp.nullable().optional(),
    notificationId: z.string().max(200).nullable().optional(),
    completedAt: timestamp.nullable().optional(),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .strict()
  .refine((p) => Date.parse(p.dueAt) >= Date.parse(p.promisedAt), {
    message: t.errors.deadline,
    path: ['dueAt'],
  });
export type PromiseRecord = z.infer<typeof recordSchema>;
export const inputSchema = z
  .object({
    title: z.string().trim().min(1, t.errors.title).max(200, t.errors.title),
    personName: z.string().trim().min(1, t.errors.person).max(100, t.errors.person),
    promisedAt: timestamp,
    dueAt: timestamp,
    notes: z.string().max(4000, t.errors.notes),
    reminder: z.enum(reminderOptions),
    customReminderAt: z.string(),
  })
  .superRefine((v, ctx) => {
    if (Date.parse(v.dueAt) < Date.parse(v.promisedAt))
      ctx.addIssue({ code: 'custom', path: ['dueAt'], message: t.errors.deadline });
    if (
      v.reminder === 'custom' &&
      (!Number.isFinite(Date.parse(v.customReminderAt)) ||
        Date.parse(v.customReminderAt) <= Date.now() ||
        Date.parse(v.customReminderAt) > Date.parse(v.dueAt))
    )
      ctx.addIssue({ code: 'custom', path: ['customReminderAt'], message: t.errors.reminder });
  });
export type PromiseInput = z.infer<typeof inputSchema>;
export const eventTypes = [
  'created',
  'edited',
  'completed',
  'cancelled',
  'restored',
  'imported',
  'followup',
] as const;
export const eventSchema = z
  .object({
    id: z.string().min(1).max(100),
    promiseId: z.string().min(1).max(100),
    type: z.enum(eventTypes),
    at: timestamp,
    detail: z.string().max(1000).nullable().optional(),
  })
  .strict();
export type PromiseEvent = z.infer<typeof eventSchema>;
export const settingsSchema = z
  .object({
    onboarding: z.boolean(),
    defaultReminder: z.enum(reminderOptions).exclude(['custom']),
    tone: z.enum(tones),
    theme: z.enum(['light', 'dark', 'system']),
    language: z.literal('en'),
    timeFormat: z.enum(['device', 'twelve', 'twentyFour']),
    syncAccountId: z.string().min(1).max(128).optional(),
    cachedAccountIds: z.array(z.string().min(1).max(128)).optional(),
  })
  .strict();
export type Settings = z.infer<typeof settingsSchema>;
export const defaultSettings: Settings = {
  onboarding: false,
  defaultReminder: 'due',
  tone: 'polite',
  theme: 'system',
  language: 'en',
  timeFormat: 'device',
};
export function statusOf(
  p: Pick<PromiseRecord, 'status' | 'dueAt'>,
  now = Date.now(),
): PromiseStatus {
  return p.status === 'completed' || p.status === 'cancelled'
    ? p.status
    : Date.parse(p.dueAt) < now
      ? 'overdue'
      : 'pending';
}
export function reminderFor(dueAt: string, option: ReminderOption, custom?: string): string | null {
  if (option === 'none') return null;
  if (option === 'custom') return custom || null;
  const date = new Date(dueAt);
  // Calendar arithmetic preserves local wall-clock time across DST changes.
  date.setDate(date.getDate() - (option === 'dayBefore' ? 1 : option === 'threeBefore' ? 3 : 0));
  return date.toISOString();
}
export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 8)}`;
}
export function makeRecord(input: PromiseInput, previous?: PromiseRecord): PromiseRecord {
  const v = inputSchema.parse(input);
  const now = new Date().toISOString();
  return recordSchema.parse({
    ...previous,
    id: previous?.id ?? newId(),
    title: v.title,
    personName: v.personName,
    promisedAt: v.promisedAt,
    dueAt: v.dueAt,
    notes: v.notes,
    status: previous?.status ?? 'pending',
    reminderAt: reminderFor(v.dueAt, v.reminder, v.customReminderAt),
    notificationId: null,
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
  });
}
export function transition(
  p: PromiseRecord,
  status: 'pending' | 'completed' | 'cancelled',
): PromiseRecord {
  const now = new Date().toISOString();
  return {
    ...p,
    status,
    notificationId: null,
    completedAt: status === 'completed' ? now : null,
    updatedAt: now,
  };
}
