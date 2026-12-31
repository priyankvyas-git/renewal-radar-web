import type { ReminderSettings } from "./api";
import { formatTime } from "./format-time";

/** For example "Reminders are sent 15, 7 and 1 days before expiry at 9:30 am, and on the expiry day at 12:00 am (India time)." */
export function describeReminders({ daysBefore, remindAfterExpiry, reminderTime }: ReminderSettings) {
  const days = new Intl.ListFormat("en-GB").format(daysBefore.map(String));
  const unit = daysBefore.length === 1 && daysBefore[0] === 1 ? "day" : "days";
  const time = formatTime(reminderTime);
  const after = remindAfterExpiry ? `, then every day at ${time} until it is renewed` : "";
  return `Reminders are sent ${days} ${unit} before expiry at ${time}, and on the expiry day at 12:00 am${after} (India time).`;
}
