import Link from "next/link";
import type { ServiceRecord } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { formatTime } from "@/lib/format-time";
import styles from "./reminder-settings-form.module.css";

const DAY_MS = 86_400_000;

const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

const count = (days: number) => `${days} ${days === 1 ? "day" : "days"}`;

function fromToday(days: number) {
  if (days < 0) return "Date passed";
  if (days === 0) return "Today";
  return days === 1 ? "Tomorrow" : `In ${count(days)}`;
}

/** The dates a service's reminders are sent on, following the same rules as the API's reminder worker. */
export function ReminderSchedule({
  service: { expiryDate, oneTimeReminderDate, recipients, isActive },
  daysLeft,
  days,
  time,
  afterExpiry,
  serviceHref,
}: {
  service: ServiceRecord;
  /** Whole days until the service expires; negative once it has. */
  daysLeft: number;
  days: number[];
  /** India time, or empty while it is being typed. */
  time: string;
  afterExpiry: boolean;
  /** The service's own page, where its reminder emails are set. */
  serviceHref: string;
}) {
  const at = time ? formatTime(time) : "time not set";
  const expiry = Date.parse(expiryDate);
  const extraDay = oneTimeReminderDate ? (expiry - Date.parse(oneTimeReminderDate)) / DAY_MS : undefined;
  const reminders = [
    ...days.map((before) => ({ before, label: `${count(before)} before expiry`, at })),
    // On the same date as another reminder, only one email is sent.
    ...(extraDay !== undefined && !days.includes(extraDay)
      ? [{ before: extraDay, label: "One extra reminder", at }]
      : []),
    { before: 0, label: "On the expiry day", at: formatTime("00:00") },
  ].sort((a, b) => b.before - a.before);
  const next = reminders.find(({ before }) => daysLeft >= before);

  return (
    <section className={`${styles.panel} ${styles.schedule}`} aria-labelledby="reminder-schedule">
      <h2 id="reminder-schedule">When you will get emails</h2>
      <p>All times are India time.</p>
      {!isActive && <p className={styles.warning}>This service is inactive, so nothing is sent until you turn it on.</p>}
      {days.length === 0 && <p className={styles.warning}>No early reminders yet. Select the days to add them.</p>}
      <ol className={styles.timeline}>
        {reminders.map((reminder) => {
          const { before, label } = reminder;
          const date = new Date(expiry - before * DAY_MS);
          const state = daysLeft < before ? styles.passed : reminder === next ? styles.next : undefined;
          return (
            <li key={before} className={state}>
              <span className={styles.label}>
                {label}
                <span className={styles.when}>{fromToday(daysLeft - before)}</span>
              </span>
              <span className={styles.date}>
                {weekday.format(date)} {formatDate(date.toISOString())}, {reminder.at}
              </span>
            </li>
          );
        })}
        {afterExpiry && (
          <li>
            <span className={styles.label}>After expiry</span>
            <span className={styles.date}>Every day at {at}, until renewed</span>
          </li>
        )}
      </ol>
      <div className={styles.recipients}>
        <strong>Emails go to</strong>
        {recipients.length > 0 ? (
          <ul>
            {recipients.map((email) => (
              <li key={email}>{email}</li>
            ))}
          </ul>
        ) : (
          <p className={styles.warning}>
            Nobody yet. <Link href={serviceHref}>Add a reminder email</Link>
          </p>
        )}
      </div>
    </section>
  );
}
