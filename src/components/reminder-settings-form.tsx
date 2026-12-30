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
          label: "Days before expiry",
          type: "days",
          autoComplete: "off",
          defaultValue: settings.daysBefore.join(","),
          hint: "Select up to 10. A reminder is also sent on the expiry day.",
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
