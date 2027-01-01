import Button from "@mui/material/Button";
import styles from "@/components/page.module.css";
import { SOON_DAYS } from "@/lib/expiry-note";
import { ServicesTable, type ServiceRow } from "./services-table";

/** Choices for `?show=`, which the dashboards link to. As on the dashboards, only active services count as expired. */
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

/** The services table with its filters above. `show` is the page's `?show=`, and `path` is the page's own address. */
export function FilteredServices({
  services,
  show,
  path,
}: {
  services: ServiceRow[];
  show: string | string[] | undefined;
  path: string;
}) {
  const current = FILTERS.find((filter) => filter.show === show) ?? FILTERS[0];
  const shown = services.filter(current.matches);

  return (
    <>
      <nav aria-label="Filter services" className={styles.filters}>
        {FILTERS.map((filter) => (
          <Button
            key={filter.label}
            href={filter.show ? `${path}?show=${filter.show}` : path}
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
        <ServicesTable key={current.label} services={shown} basePath={path} />
      )}
    </>
  );
}
