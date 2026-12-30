import Button from "@mui/material/Button";
import type { Metadata } from "next";
import table from "@/components/page.module.css";
import { api, type ServiceRecord } from "@/lib/api";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import styles from "./dashboard.module.css";
import { ServicesTable } from "./services-table";

export const metadata: Metadata = { title: "Services | Renewal Radar" };

/** A steady colour per project, so two workspaces are easy to tell apart. */
function projectColour(id: string) {
  return `hsl(${parseInt(id.slice(0, 8), 16) % 360} 55% 28%)`;
}

export default async function DashboardPage() {
  const account = await requireProjectAccount();
  const { project } = account;
  const services = await api<ServiceRecord[]>("/records", {
    token: await getSessionToken(),
  });

  return (
    <>
      <p className={styles.welcome}>Welcome, {account.name}.</p>
      <section
        className={styles.workspace}
        style={{ borderTopColor: projectColour(project.id) }}
      >
        <div className={styles.identity}>
          <span
            className={styles.badge}
            style={{ background: projectColour(project.id) }}
            aria-hidden="true"
          >
            {[...project.name][0].toUpperCase()}
          </span>
          <h1>{project.name}</h1>
        </div>
      </section>
      <section className={styles.services}>
        <div className={table.heading}>
          <div>
            <h2>Services</h2>
            <p>
              {services.length === 1
                ? "1 service"
                : `${services.length} services`}
            </p>
          </div>
          <div className={table.actions}>
            <Button href="/dashboard/services/new" variant="contained" size="large">
              Add service
            </Button>
          </div>
        </div>
        {services.length === 0 ? (
          <div className={`${table.panel} ${table.empty}`}>
            <h2>No services yet</h2>
            <p>
              Add a domain, server, SSL certificate or anything else that
              expires.
            </p>
          </div>
        ) : (
          <ServicesTable
            services={services.map((service) => ({
              ...service,
              expiryText: formatDate(service.expiryDate),
              daysLeft: daysUntil(service.expiryDate),
            }))}
          />
        )}
      </section>
    </>
  );
}
