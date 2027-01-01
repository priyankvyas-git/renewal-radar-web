import ExpiredIcon from "@mui/icons-material/ErrorOutlined";
import FailedIcon from "@mui/icons-material/UnsubscribeOutlined";
import PeopleIcon from "@mui/icons-material/PeopleOutlined";
import ProjectsIcon from "@mui/icons-material/FolderOutlined";
import ServicesIcon from "@mui/icons-material/DnsOutlined";
import SoonIcon from "@mui/icons-material/ScheduleOutlined";
import type { Metadata } from "next";
import Link from "next/link";
import { ActivityList, Banner, Card, ExpiryChart, ExpiryList, Tiles } from "@/components/overview";
import overview from "@/components/overview.module.css";
import { api, type AdminOverview, type Project } from "@/lib/api";
import { SOON_DAYS } from "@/lib/expiry-note";
import { formatDate } from "@/lib/format-date";
import { getSessionToken, requireSuperadmin } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard | Renewal Radar" };

const NEWEST_LIMIT = 5;

export default async function AdminDashboardPage() {
  const { name } = await requireSuperadmin();
  const token = await getSessionToken();
  const [totals, projects] = await Promise.all([
    api<AdminOverview>("/projects/overview", { token }),
    api<Project[]>("/projects", { token }),
  ]);
  const { expired, expiringSoon, failedReminders, attention, activity } = totals;
  const needAttention = expired + expiringSoon;

  return (
    <>
      <Banner
        welcome={`Welcome, ${name}`}
        title="All projects"
        expired={expired}
        expiringSoon={expiringSoon}
        total={totals.records}
      >
        <Link href="/admin/projects/new" className="button secondary">Create project</Link>
      </Banner>

      <Tiles
        tiles={[
          { label: "Projects", value: totals.projects, Icon: ProjectsIcon, tone: "primary", href: "/admin/projects" },
          { label: "Users", value: totals.users, Icon: PeopleIcon, tone: "primary", href: "/admin/users" },
          { label: "Services", value: totals.records, Icon: ServicesIcon, tone: "primary", href: "/admin/services" },
          {
            label: "Expired services",
            value: expired,
            Icon: ExpiredIcon,
            tone: expired ? "error" : "neutral",
            href: "/admin/services?show=expired",
          },
          {
            label: `Expiring within ${SOON_DAYS} days`,
            value: expiringSoon,
            Icon: SoonIcon,
            tone: expiringSoon ? "warning" : "neutral",
            href: "/admin/services?show=soon",
          },
          {
            label: "Failed emails, last 7 days",
            value: failedReminders,
            Icon: FailedIcon,
            tone: failedReminders ? "error" : "neutral",
          },
        ]}
      />

      <div className={overview.columns}>
        <div className={overview.stack}>
          <Card
            title="Needs attention"
            aside={
              needAttention > attention.length && (
                <span className={overview.count}>First {attention.length} of {needAttention}</span>
              )
            }
          >
            {attention.length === 0 ? (
              <p className={overview.none}>No service has expired or expires within {SOON_DAYS} days.</p>
            ) : (
              <ExpiryList
                services={attention.map((service) => ({
                  ...service,
                  href: `/admin/projects/${service.projectId}`,
                  detail: `${service.projectName}, ${service.itemType}`,
                }))}
              />
            )}
          </Card>
          <Card title="Upcoming expiries" aside={<span className={overview.count}>Active services by month</span>}>
            <ExpiryChart counts={new Map(totals.expiryMonths.map(({ month, count }) => [month, count]))} />
          </Card>
        </div>
        <div className={overview.stack}>
          <Card title="Recent activity">
            <ActivityList activity={activity.map((item) => ({ ...item, href: `/admin/projects/${item.projectId}` }))} />
          </Card>
          <Card title="Newest projects" aside={<Link href="/admin/projects">All projects</Link>}>
            {projects.length === 0 ? (
              <p className={overview.none}>A project appears here when you create one or someone signs up.</p>
            ) : (
              <ul className={overview.list}>
                {projects.slice(0, NEWEST_LIMIT).map((project) => (
                  <li key={project.id} className={overview.expiry}>
                    <div>
                      <Link href={`/admin/projects/${project.id}`}>{project.name}</Link>
                      <p>{project.users.map((user) => user.email).join(", ")}</p>
                    </div>
                    <div className={overview.when}>
                      <p>
                        <time dateTime={project.createdAt}>{formatDate(project.createdAt)}</time>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
