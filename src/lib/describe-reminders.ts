import type { ReminderSettings } from "./api";

/** For example "Reminders are sent at 10:00 am India time, 15, 7 and 1 days before expiry and on the expiry day." */
export function describeReminders({ daysBefore, remindAfterExpiry }: ReminderSettings) {
  const days = new Intl.ListFormat("en-GB").format(daysBefore.map(String));
  const unit = daysBefore.length === 1 && daysBefore[0] === 1 ? "day" : "days";
  const when = `Reminders are sent at 10:00 am India time, ${days} ${unit} before expiry and on the expiry day`;
  return remindAfterExpiry ? `${when}, then every day until it is renewed.` : `${when}.`;
}
