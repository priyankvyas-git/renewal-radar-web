import type { ServiceRecord } from "./api";

/**
 * The API only keeps `isActive`. An active service is shown as a draft until its reminder is set,
 * which takes both the days to send it on and someone to send it to.
 */
export function serviceStatus({
  isActive,
  daysBefore,
  recipients,
}: Pick<ServiceRecord, "isActive" | "daysBefore" | "recipients">) {
  if (!isActive) return "Inactive";
  return daysBefore.length > 0 && recipients.length > 0 ? "Active" : "Draft";
}
