const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

/** For example "28 Dec 2026". In India time, where a plain calendar date stays the same day. */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

/** India is always 5 hours 30 minutes ahead of UTC. */
const INDIA_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Whole days from today to a calendar date; negative once it has passed. Today is in India time. */
export function daysUntil(date: string) {
  const today = new Date(Date.now() + INDIA_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
  return (Date.parse(date) - Date.parse(today)) / 86_400_000;
}
