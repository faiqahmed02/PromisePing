import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useAppStore } from '@/store/useAppStore';
export function useNotificationRouting(enabled: boolean) {
  const handled = useRef(new Set<string>());
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const open = async (response: Notifications.NotificationResponse | null) => {
      if (!response || !active) return;
      const key = `${response.notification.request.identifier}:${response.notification.date}:${response.actionIdentifier}`;
      if (handled.current.has(key)) return;
      handled.current.add(key);
      const id = response.notification.request.content.data?.promiseId;
      await Notifications.clearLastNotificationResponseAsync();
      if (
        active &&
        typeof id === 'string' &&
        useAppStore.getState().promises.some((p) => p.id === id)
      )
        router.push({ pathname: '/promises/[id]', params: { id } });
    };
    void Notifications.getLastNotificationResponseAsync()
      .then(open)
      .catch(() => {});
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      void open(response).catch(() => {});
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, [enabled]);
}
