import { parseBackup } from './schema';
import { t } from '@/locales';
export async function exportFile(raw: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `PromisePing-${Date.now()}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function pickBackup(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.oncancel = () => resolve(null);
    input.onchange = async () => {
      try {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        if (file.size > 20_000_000) throw new Error(t.errors.invalidBackup);
        const raw = await file.text();
        parseBackup(raw);
        resolve(raw);
      } catch {
        reject(new Error(t.errors.invalidBackup));
      }
    };
    input.click();
  });
}
