import type { ReminderSettings } from "@/lib/api";
import { Form, type FormState } from "./form";

/** A project's reminder settings, as edited by its own users and by the superadmin. */
export function ReminderSettingsForm({
  settings,
  action,
}: {
  settings: ReminderSettings;
  action: (state: FormState, form: FormData) => Promise<FormState>;
}) {
  return (
    <Form
      action={action}
      submitLabel="Save settings"
      pendingLabel="Saving…"
      fields={[
        {
          name: "daysBefore",
          label: "Send expiry reminders at the below interval days",
          type: "days",
          autoComplete: "off",
          defaultValue: settings.daysBefore.join(","),
          hint: "Select up to 10. A reminder is also sent on the expiry day, at 12:00 am.",
        },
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
