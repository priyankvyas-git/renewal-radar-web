/** Needs an ending such as ".com", which the browser's own email check doesn't. */
export const EMAIL_PATTERN = String.raw`[^\s@]+@[^\s@]+\.[^\s@.]{2,}`;
