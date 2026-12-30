/** Splits text such as "15, 7, 1" at its commas, ignoring spaces and empty parts. */
export const splitList = (text: string) => text.split(",").map((part) => part.trim()).filter(Boolean);
