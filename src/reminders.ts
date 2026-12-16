import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { planReminders } from './reminderTimes';

const native = Platform.OS !== 'web';
if (native) Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function allowReminders() {
  if (!native) return false;
  const now = await Notifications.getPermissionsAsync();
  return now.granted || (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted;
}

/** Replaces every notification for one routine. They are scheduled on the phone; nothing goes through a server. */
let queue: Promise<unknown> = Promise.resolve();
export function syncReminders(id: string, title: string, times: string[], days?: number[]) {
  if (!native) return;
  queue = queue.then(async () => {
    const old = (await Notifications.getAllScheduledNotificationsAsync()).filter((n) => n.identifier.startsWith(`${id}-`));
    for (const n of old) await Notifications.cancelScheduledNotificationAsync(n.identifier);
    const { DAILY, WEEKLY } = Notifications.SchedulableTriggerInputTypes;
    for (const r of planReminders(id, times, days)) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.key,
        content: { title: 'Time to stretch', body: title, sound: true, data: { plan: id } },
        trigger: r.weekday ? { type: WEEKLY, weekday: r.weekday, hour: r.hour, minute: r.minute } : { type: DAILY, hour: r.hour, minute: r.minute },
      });
    }
  }).catch((e) => console.warn('Could not update reminders', e));
}
