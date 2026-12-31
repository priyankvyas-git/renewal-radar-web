const rupeeFormat = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  trailingZeroDisplay: "stripIfInteger",
});

/** For example "₹2,000" or "₹1,999.50". */
export const formatRupees = (amount: number) => rupeeFormat.format(amount);

/**
 * Reads an amount such as "2,000" or "₹1,999.50". Empty text gives null, and anything that isn't an amount of 0 or more
 * with at most two decimals gives undefined.
 */
export function parseRupees(text: string): number | null | undefined {
  const digits = text.replace(/[₹,\s]/g, "");
  if (!digits) return text.trim() ? undefined : null;
  return /^\d{1,10}(\.\d{1,2})?$/.test(digits) ? Number(digits) : undefined;
}
