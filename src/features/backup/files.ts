import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { parseBackup } from './schema';
import { t } from '@/locales';
export async function exportFile(raw: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error(t.errors.share);
  const file = new File(Paths.cache, `PromisePing-${Date.now()}.json`);
  try {
    file.create();
    await file.write(raw);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: t.export,
    });
  } finally {
    if (file.exists) file.delete();
  }
}
export async function pickBackup(): Promise<string | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = new File(asset.uri);
  try {
    if ((asset.size ?? file.size) > 20_000_000) throw new Error(t.errors.invalidBackup);
    const raw = await file.text();
    parseBackup(raw);
    return raw;
  } finally {
    if (file.exists) file.delete();
  }
}
