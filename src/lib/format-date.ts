const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

/** For example "28 Dec 2026". In India time, where a plain calendar date stays the same day. */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/** For example "28 Dec 2026, 9:30 am", in India time. */
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));

/** India is always 5 hours 30 minutes ahead of UTC. */
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

/** This month in India and the ones after it, for example { key: "2027-03", label: "Mar" }. */
export function monthsFromNow(count: number) {
  const now = new Date(Date.now() + INDIA_OFFSET_MS);
  return Array.from({ length: count }, (_, index) => {
    const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + index, 1));
    return { key: month.toISOString().slice(0, 7), label: monthFormat.format(month) };
  });
}

/** Today in India, such as "2027-03-31". */
export const today = () => new Date(Date.now() + INDIA_OFFSET_MS).toISOString().slice(0, 10);

/** A new expiry date has to be at least this many days from today. */
export const MIN_EXPIRY_DAYS = 7;

/** The first date that can be chosen as a new expiry date, such as "2027-04-07". */
export const earliestExpiry = () =>
  new Date(Date.parse(today()) + MIN_EXPIRY_DAYS * 86_400_000).toISOString().slice(0, 10);

/** Whole days from today to a calendar date; negative once it has passed. Today is in India time. */
export function daysUntil(date: string) {
  return (Date.parse(date) - Date.parse(today())) / 86_400_000;
}
