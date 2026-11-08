import { interpolate, t } from '@/locales';
import { PromiseRecord, Tone } from '@/features/promises/model';
export function generateMessage(p: PromiseRecord, tone: Tone, locale?: string) {
  return interpolate(t.templates[tone], {
    name: p.personName,
    promise: p.title,
    dueDate: new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(p.dueAt)),
  });
}
