const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** For example "28 Dec 2026". In UTC, until the project's time zone is decided. */
export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
