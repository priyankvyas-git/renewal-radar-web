import Button from "@mui/material/Button";
import type { Metadata } from "next";
import styles from "@/components/page.module.css";
import { api, type ServiceRecord } from "@/lib/api";
import { SOON_DAYS } from "@/lib/expiry-note";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { ServicesTable, type ServiceRow } from "./services-table";

export const metadata: Metadata = { title: "Services | Renewal Radar" };

/** Choices for `?show=`, which the dashboard links to. As on the dashboard, only active services count as expired. */
const FILTERS: { show?: string; label: string; matches: (service: ServiceRow) => boolean }[] = [
  { label: "All", matches: () => true },
  { show: "expired", label: "Expired", matches: ({ isActive, daysLeft }) => isActive && daysLeft < 0 },
  {
    show: "soon",
    label: `Expiring within ${SOON_DAYS} days`,
    matches: ({ isActive, daysLeft }) => isActive && daysLeft >= 0 && daysLeft <= SOON_DAYS,
  },
  { show: "inactive", label: "Inactive", matches: ({ isActive }) => !isActive },
];

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { project } = await requireProjectAccount();
  const records = await api<ServiceRecord[]>("/records", { token: await getSessionToken() });
  const services = records.map((service) => ({
    ...service,
    expiryText: formatDate(service.expiryDate),
    daysLeft: daysUntil(service.expiryDate),
  }));
  const { show } = await searchParams;
  const current = FILTERS.find((filter) => filter.show === show) ?? FILTERS[0];
  const shown = services.filter(current.matches);

  return (
    <>
      <p className={styles.project}>Project: {project.name}</p>
      <div className={styles.heading}>
        <div>
          <h1>Services</h1>
          <p>{services.length === 1 ? "1 service" : `${services.length} services`}</p>
        </div>
        <Button href="/dashboard/services/new" variant="contained" size="large">
          Add service
        </Button>
      </div>
      {services.length === 0 ? (
        <div className={`${styles.panel} ${styles.empty}`}>
          <h2>No services yet</h2>
          <p>Add a domain, server, SSL certificate or anything else that expires.</p>
        </div>
      ) : (
        <>
          <nav aria-label="Filter services" className={styles.filters}>
            {FILTERS.map((filter) => (
              <Button
                key={filter.label}
                href={filter.show ? `/dashboard/services?show=${filter.show}` : "/dashboard/services"}
                size="small"
                variant={filter === current ? "contained" : "outlined"}
                aria-current={filter === current ? "page" : undefined}
                sx={{ borderRadius: 999, paddingInline: 2, fontSize: 15 }}
              >
                {filter.label} ({services.filter(filter.matches).length})
              </Button>
            ))}
          </nav>
          {shown.length === 0 ? (
            <div className={`${styles.panel} ${styles.empty}`}>
              <p>No services match this filter.</p>
            </div>
          ) : (
            <ServicesTable key={current.label} services={shown} />
          )}
        </>
      )}
    </>
  );
}
