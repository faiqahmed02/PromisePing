import type { NotificationPort } from './policy';
import { t } from '@/locales';
export type Permission = 'granted' | 'denied' | 'undetermined' | 'unavailable';
export async function notificationPermission(_request = false): Promise<Permission> {
  return 'unavailable';
}
export const notificationPort: NotificationPort = {
  async list() {
    return [];
  },
  async cancel(_id: string) {},
  async schedule() {
    throw new Error(t.unavailable);
  },
};
export function configureNotifications() {}
