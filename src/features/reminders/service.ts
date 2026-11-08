import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import { interpolate, t } from '@/locales';
import { dateLabel } from '@/features/promises/dates';
import { notificationIdentifier, NotificationPort, reminderSignature } from './policy';
export type Permission = 'granted' | 'denied' | 'undetermined' | 'unavailable';
export async function notificationPermission(request = false): Promise<Permission> {
  if (Platform.OS === 'web') return 'unavailable';
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync('promises', {
      name: t.app,
      importance: AndroidImportance.DEFAULT,
    });
  const existing = await Notifications.getPermissionsAsync();
  const result =
    request && !existing.granted && existing.canAskAgain
      ? await Notifications.requestPermissionsAsync()
      : existing;
  return result.granted || result.ios?.status === IosAuthorizationStatus.PROVISIONAL
    ? 'granted'
    : result.status === 'undetermined'
      ? 'undetermined'
      : 'denied';
}
export const notificationPort: NotificationPort = {
  async list() {
    if (Platform.OS === 'web') return [];
    return (await Notifications.getAllScheduledNotificationsAsync()).map((n) => ({
      id: n.identifier,
      signature:
        typeof n.content.data?.signature === 'string' ? n.content.data.signature : undefined,
    }));
  },
  async cancel(id) {
    if (Platform.OS !== 'web') await Notifications.cancelScheduledNotificationAsync(id);
  },
  async schedule(p) {
    return Notifications.scheduleNotificationAsync({
      identifier: notificationIdentifier(p.id),
      content: {
        title: t.notificationTitle,
        body: interpolate(t.notificationBody, {
          name: p.personName,
          promise: p.title,
          dueDate: dateLabel(p.dueAt, false),
        }),
        data: { promiseId: p.id, signature: reminderSignature(p) },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(p.reminderAt!),
        channelId: 'promises',
      },
    });
  },
};
export function configureNotifications() {
  if (Platform.OS !== 'web')
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
}
