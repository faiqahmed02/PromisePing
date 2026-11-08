import { en } from './en';
// Add locale dictionaries here. Persist a locale code in settings; English is the MVP fallback.
export const t = en;
export function interpolate(template: string, values: Record<string, string>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
}
