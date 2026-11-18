import { Alert, Platform } from 'react-native';
import { t } from '@/locales';
export function notify(message: string, title: string = t.app) {
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert(title, message);
}
export function confirm(
  title: string,
  body: string,
  action: () => void,
  destructive = true,
  confirmLabel: string = destructive ? t.delete : t.continue,
) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${body}`)) action();
  } else
    Alert.alert(title, body, [
      { text: t.cancel, style: 'cancel' },
      {
        text: confirmLabel,
        style: destructive ? 'destructive' : 'default',
        onPress: action,
      },
    ]);
}
export function report(error: unknown) {
  notify(
    error instanceof Error && !error.message.startsWith('[') ? error.message : t.errors.generic,
    t.error,
  );
}
