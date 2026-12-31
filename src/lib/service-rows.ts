import type { ServiceRow } from "@/app/dashboard/services/services-table";
import type { ServiceRecord } from "./api";
import { daysUntil, formatDate } from "./format-date";

/** For example "1 Sept, 2027". */
const tableDate = (iso: string) => formatDate(iso).replace(/ (\d{4})$/, ", $1");

/** Adds the dates as the services table shows them. */
export const toServiceRows = (services: ServiceRecord[]): ServiceRow[] =>
  services.map((service) => ({
    ...service,
    expiryText: tableDate(service.expiryDate),
    createdText: tableDate(service.createdAt),
    daysLeft: daysUntil(service.expiryDate),
  }));
