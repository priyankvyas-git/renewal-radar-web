import type { FormState } from "@/components/form";
import Link from "next/link";
import { api, type ReminderSettings, type ServiceRecord } from "@/lib/api";
import { describeReminders } from "@/lib/describe-reminders";
import { getSessionToken } from "@/lib/session";
import styles from "@/components/page.module.css";
import { ServiceFields } from "./service-fields";

/** The fields for adding a service, or for changing the one given. */
export async function ServiceForm({
  action,
  service,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  service?: ServiceRecord;
}) {
  const token = await getSessionToken();
  const [itemTypes, settings] = await Promise.all([
    api<string[]>("/item-types", { token }),
    api<ReminderSettings>("/reminder-settings", { token }),
  ]);

  return (
    <>
      <p className={styles.reminders}>
        {describeReminders(settings)} <Link href="/dashboard/reminders">Change for the whole project</Link>
      </p>
      <ServiceFields action={action} itemTypes={itemTypes} service={service} />
    </>
  );
}
