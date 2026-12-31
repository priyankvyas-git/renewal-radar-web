/** For example "9:30 am" for "09:30". */
export function formatTime(time: string) {
  const [hour, minute] = time.split(":");
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "am" : "pm"}`;
}

/** India is always 5 hours 30 minutes ahead of UTC. */
const INDIA_OFFSET_MINUTES = 330;
const DAY_MINUTES = 24 * 60;

/** An India time in UTC, for example "04:00 UTC" for "09:30", or "18:30 UTC the day before" for "00:00". */
export function formatUtcTime(indiaTime: string) {
  const [hour, minute] = indiaTime.split(":").map(Number);
  const minutes = hour * 60 + minute - INDIA_OFFSET_MINUTES;
  const inDay = (minutes + DAY_MINUTES) % DAY_MINUTES;
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(inDay / 60))}:${pad(inDay % 60)} UTC${minutes < 0 ? " the day before" : ""}`;
}
