import { Form, type FormState } from "@/components/form";
import Link from "next/link";
import { api, type ReminderSettings, type ServiceRecord } from "@/lib/api";
import { describeReminders } from "@/lib/describe-reminders";
import { getSessionToken } from "@/lib/session";
import styles from "@/components/page.module.css";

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
      <Form
        action={action}
        submitLabel={service ? "Save service" : "Add service"}
        pendingLabel="Saving…"
        fields={[
          {
            name: "name",
            label: "Service name",
            autoComplete: "off",
            defaultValue: service?.name,
            hint: "For example, example.com or Production server",
            minLength: 2,
            maxLength: 200,
          },
          {
            name: "itemType",
            label: "Type",
            autoComplete: "off",
            options: itemTypes,
            defaultValue: service?.itemType,
            minLength: 2,
            maxLength: 80,
          },
          {
            name: "expiryDate",
            label: "Expiry date",
            type: "date",
            autoComplete: "off",
            defaultValue: service?.expiryDate,
            hint: service && "When you renew, enter the new date. The previous one is kept below.",
            min: "2000-01-01",
            max: "2099-12-31",
          },
          {
            name: "recipients",
            label: "Reminder emails",
            type: "email",
            multiple: true,
            autoComplete: "off",
            defaultValue: service?.recipients.join(", "),
            hint: "Who handles this service. Separate several emails with commas.",
          },
          {
            name: "oneTimeReminderDate",
            label: "Other reminder date",
            type: "date",
            optional: true,
            autoComplete: "off",
            defaultValue: service?.oneTimeReminderDate ?? undefined,
            hint: "One extra reminder, sent only once on this date. Must be before the expiry date.",
          },
          {
            name: "notes",
            label: "Notes",
            type: "textarea",
            optional: true,
            autoComplete: "off",
            defaultValue: service?.notes ?? undefined,
            hint: "Don’t store passwords or other login details here.",
            maxLength: 2000,
          },
        ]}
      />
    </>
  );
}
