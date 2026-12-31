/** Services expiring within this many days are highlighted. */
export const SOON_DAYS = 30;

/** For example "In 12 days", with the MUI text style to show it in. */
export function expiryNote(days: number) {
  const count = `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"}`;
  if (days < 0) return { text: `Expired ${count} ago`, color: "error.main", fontWeight: 600 };
  const text = days === 0 ? "Expires today" : `In ${count}`;
  return days <= SOON_DAYS
    ? { text, color: "warning.main", fontWeight: 600 }
    : { text, color: "text.secondary", fontWeight: 400 };
}
