import type { Metadata } from "next";
import { AddServiceSteps } from "@/app/dashboard/services/add-service-steps";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getProject } from "@/lib/get-project";
import { getService } from "@/lib/get-service";
import { requireSuperadmin } from "@/lib/session";
import { finishProjectService, updateProjectServiceReminders } from "../../actions";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

/**
 * When the reminders of a service in any project are sent. With `?new=1` it is the second step of adding the service.
 */
export default async function ProjectServiceRemindersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; serviceId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireSuperadmin();
  const { id, serviceId } = await params;
  const isNew = (await searchParams).new === "1";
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
      <h1>{isNew ? "Set up reminders" : "Reminder settings"}</h1>
      <p className={styles.intro}>
        {service.name} {daysLeft < 0 ? "expired" : "expires"} on {formatDate(service.expiryDate)}.
        {isNew && " It is saved as a draft, and becomes active once you finish this step."}
      </p>
      {isNew && <AddServiceSteps current={2} />}
      <ReminderSettingsForm
        settings={service}
        service={service}
        serviceHref={`${projectPath}/services/${service.id}`}
        daysLeft={daysLeft}
        action={(isNew ? finishProjectService : updateProjectServiceReminders).bind(null, project.id, service.id)}
        submitLabel={isNew ? "Finish" : undefined}
      />
    </>
  );
}
