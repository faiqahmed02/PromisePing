import { z } from 'zod';
import { recordSchema, eventSchema, settingsSchema } from '@/features/promises/model';
import { t } from '@/locales';
export const backupSchema = z
  .object({
    version: z.literal(1),
    exportedAt: z.string().datetime({ offset: true }),
    promises: z.array(recordSchema).max(10000),
    events: z.array(eventSchema).max(100000),
    settings: settingsSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const ids = new Set(data.promises.map((p) => p.id));
    const eventIds = new Set(data.events.map((e) => e.id));
    if (
      ids.size !== data.promises.length ||
      eventIds.size !== data.events.length ||
      data.events.some((e) => !ids.has(e.promiseId))
    )
      ctx.addIssue({ code: 'custom', message: t.errors.invalidBackup });
  });
export function parseBackup(raw: string) {
  if (raw.length > 20_000_000) throw new Error(t.errors.invalidBackup);
  return backupSchema.parse(JSON.parse(raw));
}
