import type { FormState } from "@/components/form";
import Link from "next/link";
import { api, type Project, type ServiceRecord } from "@/lib/api";
import { describeReminderTimes } from "@/lib/describe-reminders";
import { getSessionToken } from "@/lib/session";
import styles from "@/components/page.module.css";
import { ServiceFields } from "./service-fields";

/**
 * The fields for adding a service, or for changing the one given. The superadmin has no project of their own, so their
 * pages pass the `project` it belongs to.
 */
export async function ServiceForm({
  action,
  service,
  project,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  service?: ServiceRecord;
  project?: Project;
}) {
  const token = await getSessionToken();
  const itemTypes = await api<string[]>(project ? `/projects/${project.id}/item-types` : "/item-types", { token });

  return (
    <>
      {/* The superadmin sets these in the form itself, and a project's own users in the next step when they add a service. */}
      {!project && service && (
        <p className={styles.reminders}>
          {describeReminderTimes(service)}{" "}
          <Link href={`/dashboard/services/${service.id}/reminders`}>Change the reminder days and time</Link>
        </p>
      )}
      {/* The key starts it afresh after "Mark as renewed", so that saving can't bring the old dates back. */}
      <ServiceFields
        key={service && `${service.expiryDate} ${service.issueDate}`}
        action={action}
        itemTypes={itemTypes}
        service={service}
        reminders={project && (service ?? project.reminderSettings)}
        reminderStep={!project && !service}
      />
    </>
  );
}
