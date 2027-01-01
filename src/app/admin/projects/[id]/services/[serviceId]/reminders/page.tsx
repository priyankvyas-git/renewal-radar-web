import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getProject } from "@/lib/get-project";
import { getService } from "@/lib/get-service";
import { requireSuperadmin } from "@/lib/session";
import { updateProjectServiceReminders } from "../../actions";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

/** When the reminders of a service in any project are sent. */
export default async function ProjectServiceRemindersPage({
  params,
}: {
  params: Promise<{ id: string; serviceId: string }>;
}) {
  await requireSuperadmin();
  const { id, serviceId } = await params;
  const project = await getProject(id);
  const service = await getService(`/projects/${project.id}/records`, serviceId);
  const daysLeft = daysUntil(service.expiryDate);
  const projectPath = `/admin/projects/${project.id}`;

  return (
    <>
      <Breadcrumbs
        home="/admin"
        parent={[
          { href: "/admin/projects", label: "Projects" },
          { href: projectPath, label: project.name },
          { href: `${projectPath}/services/${service.id}`, label: service.name },
        ]}
        current="Reminder settings"
      />
      <h1>Reminder settings</h1>
      <p className={styles.intro}>
        {service.name} {daysLeft < 0 ? "expired" : "expires"} on {formatDate(service.expiryDate)}.
      </p>
      <ReminderSettingsForm
        settings={service}
        service={service}
        serviceHref={`${projectPath}/services/${service.id}`}
        daysLeft={daysLeft}
        action={updateProjectServiceReminders.bind(null, project.id, service.id)}
      />
    </>
  );
}
