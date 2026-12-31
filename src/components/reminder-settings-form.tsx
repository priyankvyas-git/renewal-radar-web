import type { ReminderSettings } from "@/lib/api";
import { Form, type FormState } from "./form";

/**
 * A project's reminder settings, as edited by its own users and by the superadmin. When opened from a service, it also
 * has that service's own `daysBefore`.
 */
export function ReminderSettingsForm({
  settings,
  daysBefore,
  action,
  submitLabel = "Save settings",
}: {
  settings: ReminderSettings;
  daysBefore?: number[];
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel?: string;
}) {
  return (
    <Form
      action={action}
      submitLabel={submitLabel}
      pendingLabel="Saving…"
      fields={[
        ...(daysBefore
          ? [
              {
                name: "daysBefore",
                label: "Remind before expiry *",
                type: "days" as const,
                autoComplete: "off",
                defaultValue: daysBefore.join(","),
                hint: "Only for this service. Select 1 to 10. One is also sent on the expiry day, and days already past are skipped.",
              },
            ]
          : []),
        {
          name: "reminderTime",
          label: "Reminder time (India time)",
          type: "time",
          autoComplete: "off",
          defaultValue: settings.reminderTime,
          max: "23:00",
          hint: "When reminders before and after expiry are sent. The latest is 11:00 pm. The expiry day reminder is always sent at 12:00 am (18:30 UTC the day before).",
        },
        {
          name: "remindAfterExpiry",
          label: "Remind every day after expiry, until the service is renewed",
          type: "checkbox",
          autoComplete: "off",
          defaultValue: settings.remindAfterExpiry ? "on" : "",
        },
      ]}
    />
  );
}
