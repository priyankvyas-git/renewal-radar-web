import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { daysUntil, formatDate } from "@/lib/format-date";
import { getService } from "@/lib/get-service";
import { requireProjectAccount } from "@/lib/session";
import { finishService, updateServiceReminders } from "../../actions";
import { AddServiceSteps } from "../../add-service-steps";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

/**
 * When a service's reminders are sent. With `?new=1` it is the second step of adding the service.
 */
export default async function ServiceRemindersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireProjectAccount();
  const { id } = await params;
  const isNew = (await searchParams).new === "1";
  const service = await getService("/records", id);
  const daysLeft = daysUntil(service.expiryDate);

  return (
    <>
      <Breadcrumbs
        home="/dashboard"
        parent={[
          { href: "/dashboard/services", label: "Services" },
          { href: `/dashboard/services/${service.id}`, label: service.name },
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
        daysLeft={daysLeft}
        action={(isNew ? finishService : updateServiceReminders).bind(null, service.id)}
        submitLabel={isNew ? "Finish" : undefined}
      />
    </>
  );
}
