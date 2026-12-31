import ExpiredIcon from "@mui/icons-material/ErrorOutlined";
import InactiveIcon from "@mui/icons-material/NotificationsOffOutlined";
import ServicesIcon from "@mui/icons-material/DnsOutlined";
import SoonIcon from "@mui/icons-material/ScheduleOutlined";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivityList, Banner, Card, ExpiryChart, ExpiryList, Tiles } from "@/components/overview";
import overview from "@/components/overview.module.css";
import { api, type Activity, type ReminderSettings, type ServiceRecord } from "@/lib/api";
import { describeReminderTimes } from "@/lib/describe-reminders";
import { SOON_DAYS } from "@/lib/expiry-note";
import { daysUntil } from "@/lib/format-date";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard | Renewal Radar" };

/** The most services to list under "Needs attention". The rest are on the services page. */
const ATTENTION_LIMIT = 6;

/** A steady colour per project, so two workspaces are easy to tell apart. */
function projectColour(id: string) {
  return `hsl(${parseInt(id.slice(0, 8), 16) % 360} 55% 28%)`;
}

export default async function DashboardPage() {
  const { name, project } = await requireProjectAccount();
  const token = await getSessionToken();
  const [services, activity, settings] = await Promise.all([
    api<ServiceRecord[]>("/records", { token }),
    api<Activity[]>("/activity", { token }),
    api<ReminderSettings>("/reminder-settings", { token }),
  ]);

  // Inactive services are no longer being watched, so they are only counted. The API lists the soonest expiry first.
  const active = services
    .filter((service) => service.isActive)
    .map((service) => ({ ...service, daysLeft: daysUntil(service.expiryDate) }));
  const attention = active.filter(({ daysLeft }) => daysLeft <= SOON_DAYS);
  const expired = attention.filter(({ daysLeft }) => daysLeft < 0).length;
  const expiringSoon = attention.length - expired;
  const expiryMonths = new Map<string, number>();
  for (const { daysLeft, expiryDate } of active) {
    const month = expiryDate.slice(0, 7);
    if (daysLeft >= 0) expiryMonths.set(month, (expiryMonths.get(month) ?? 0) + 1);
  }
  const withoutEmail = active.filter(({ recipients }) => recipients.length === 0);

  return (
    <>
      <Banner
        welcome={`Welcome, ${name}`}
        title={project.name}
        badge={
          <span className={styles.badge} style={{ background: projectColour(project.id) }} aria-hidden="true">
            {[...project.name][0].toUpperCase()}
          </span>
        }
        expired={expired}
        expiringSoon={expiringSoon}
        total={active.length}
      >
        <Link href="/dashboard/services" className="button secondary">View services</Link>
      </Banner>

      <Tiles
        tiles={[
          { label: "Total services", value: services.length, Icon: ServicesIcon, tone: "primary", href: "/dashboard/services" },
          {
            label: "Expired",
            value: expired,
            Icon: ExpiredIcon,
            tone: expired ? "error" : "neutral",
            href: "/dashboard/services?show=expired",
          },
          {
            label: `Expiring within ${SOON_DAYS} days`,
            value: expiringSoon,
            Icon: SoonIcon,
            tone: expiringSoon ? "warning" : "neutral",
            href: "/dashboard/services?show=soon",
          },
          {
            label: "Inactive",
            value: services.length - active.length,
            Icon: InactiveIcon,
            tone: "neutral",
            href: "/dashboard/services?show=inactive",
          },
        ]}
      />

      <div className={overview.columns}>
        <div className={overview.stack}>
          <Card
            title="Needs attention"
            aside={
              <Link href="/dashboard/services">
                {attention.length > ATTENTION_LIMIT ? `See all ${attention.length}` : "All services"}
              </Link>
            }
          >
            {attention.length === 0 ? (
              <p className={overview.none}>
                {services.length === 0
                  ? "No services yet. Add one from the Services page."
                  : `Nothing has expired or expires within ${SOON_DAYS} days.`}
              </p>
            ) : (
              <ExpiryList
                services={attention.slice(0, ATTENTION_LIMIT).map((service) => ({
                  ...service,
                  href: `/dashboard/services/${service.id}`,
                  detail: service.itemType,
                }))}
              />
            )}
          </Card>
          <Card title="Upcoming expiries" aside={<span className={overview.count}>Active services by month</span>}>
            <ExpiryChart counts={expiryMonths} />
          </Card>
          <Card title="Reminders" aside={<Link href="/dashboard/reminders">Change</Link>}>
            <p className={overview.none}>{describeReminderTimes(settings)}</p>
            {withoutEmail.length > 0 && (
              <p className={overview.missing}>
                No reminder email is set for{" "}
                {withoutEmail.length === 1 ? withoutEmail[0].name : `${withoutEmail.length} active services`}, so no reminders
                will be sent.
              </p>
            )}
          </Card>
        </div>
        <Card title="Recent activity">
          <ActivityList activity={activity.map((item) => ({ ...item, href: `/dashboard/services/${item.recordId}` }))} />
        </Card>
      </div>
    </>
  );
}
