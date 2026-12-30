import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import table from "@/components/page.module.css";
import { api, type ServiceRecord } from "@/lib/api";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard | Renewal Radar" };

/** A steady colour per project, so two workspaces are easy to tell apart. */
function projectColour(id: string) {
  return `hsl(${parseInt(id.slice(0, 8), 16) % 360} 55% 28%)`;
}

/** Records expiring within this many days are highlighted. */
const SOON_DAYS = 30;

function Expiry({ date }: { date: string }) {
  const days = daysUntil(date);
  const count = `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"}`;
  const text =
    days < 0
      ? `Expired ${count} ago`
      : days === 0
        ? "Expires today"
        : `In ${count}`;
  const tone = days < 0 ? table.expired : days <= SOON_DAYS ? table.soon : "";
  return (
    <>
      <time dateTime={date}>{formatDate(date)}</time>
      <span className={`${table.email} ${tone}`}>{text}</span>
    </>
  );
}

export default async function DashboardPage() {
  const account = await requireProjectAccount();
  const { project } = account;
  const services = await api<ServiceRecord[]>("/records", {
    token: await getSessionToken(),
  });

  return (
    <>
      <AppHeader email={account.email} />
      <main className={styles.main}>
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
                , soonest expiry first
                {services.some((service) => !service.isActive) &&
                  ", inactive ones last"}
                .
              </p>
            </div>
            <div className={table.actions}>
              <Link href="/dashboard/reminders" className="button secondary">
                Reminder settings
              </Link>
              <Link href="/dashboard/services/new" className="button">
                Add service
              </Link>
            </div>
          </div>
          <div className={table.panel}>
            {services.length === 0 ? (
              <div className={table.empty}>
                <h2>No services yet</h2>
                <p>
                  Add a domain, server, SSL certificate or anything else that
                  expires.
                </p>
              </div>
            ) : (
              <table className={table.table}>
                <thead>
                  <tr>
                    <th scope="col">Service</th>
                    <th scope="col">Type</th>
                    <th scope="col">Expires</th>
                    <th scope="col">Status</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {services.map((service) => (
                    <tr key={service.id}>
                      <th scope="row">
                        {service.name}
                        {!service.isActive ? (
                          <div className={table.notes}>Reminders are off</div>
                        ) : service.recipients.length > 0 ? (
                          <div className={table.notes}>
                            Reminds {service.recipients.join(", ")}
                          </div>
                        ) : (
                          <div className={table.missing}>No reminder email</div>
                        )}
                        {service.notes && (
                          <div className={table.notes}>{service.notes}</div>
                        )}
                      </th>
                      <td>{service.itemType}</td>
                      <td>
                        <Expiry date={service.expiryDate} />
                      </td>
                      <td>
                        <span
                          className={`${table.status} ${service.isActive ? table.active : ""}`}
                        >
                          {service.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <Link
                          href={`/dashboard/services/${service.id}`}
                          aria-label={`Edit ${service.name}`}
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
