import type { ReminderSettings } from "./api";
import { formatTime } from "./format-time";

/** For example "Reminders before expiry are sent at 9:30 am, and on the expiry day at 12:00 am (India time)." */
export function describeReminderTimes({ remindAfterExpiry, reminderTime }: ReminderSettings) {
  const time = formatTime(reminderTime);
  const after = remindAfterExpiry ? `, then every day at ${time} until it is renewed` : "";
  return `Reminders before expiry are sent at ${time}, and on the expiry day at 12:00 am${after} (India time).`;
}
