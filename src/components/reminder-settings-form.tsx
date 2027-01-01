"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import { startTransition, useActionState, useState } from "react";
import type { ReminderSettings, ServiceRecord } from "@/lib/api";
import { DayPicker } from "./day-picker";
import type { FormState } from "./form";
import styles from "./reminder-settings-form.module.css";
import { ReminderSchedule } from "./reminder-schedule";
import { AfterExpirySwitch, ReminderTimeField } from "./reminder-time-fields";

/**
 * A service's own reminder settings, with the dates its reminders will be sent on. Without a `service`, they are what new
 * services in a project start with, as edited by its own users and by the superadmin.
 */
export function ReminderSettingsForm({
  settings,
  service,
  serviceHref = `/dashboard/services/${service?.id}`,
  daysLeft = 0,
  action,
  submitLabel = "Save settings",
}: {
  settings: ReminderSettings;
  service?: ServiceRecord;
  /** The service's own page, which is elsewhere for the superadmin. */
  serviceHref?: string;
  /** Whole days until the service expires. Counted on the server, so that it is the same day there and in the browser. */
  daysLeft?: number;
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submitLabel?: string;
}) {
  const [state, submit, pending] = useActionState(action, { errors: [], values: {} });
  const [days, setDays] = useState(service?.daysBefore ?? []);
  const [time, setTime] = useState(settings.reminderTime);
  const [afterExpiry, setAfterExpiry] = useState(settings.remindAfterExpiry);
  const [edited, setEdited] = useState(false);
  const [submissions, setSubmissions] = useState(0);

  /** Only runs once the browser has found every field valid. */
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    // Includes a day that was typed but not added yet.
    const typed = new FormData(event.currentTarget).getAll("daysBefore").filter(Boolean).map(Number);
    const chosen = [...new Set(typed)];
    const form = new FormData();
    for (const day of chosen) form.append("daysBefore", String(day));
    form.set("reminderTime", time);
    form.set("remindAfterExpiry", afterExpiry ? "on" : "");
    setDays(chosen);
    setSubmissions(submissions + 1);
    setEdited(false);
    startTransition(() => submit(form));
  };

  return (
    <div className={service ? styles.layout : styles.single}>
      <form className={styles.panel} onSubmit={onSubmit} onChange={() => setEdited(true)}>
        {service && (
          <section className={styles.section}>
            <DayPicker
              // Starts afresh after each submit, so that a typed day becomes a selected one.
              key={submissions}
              id="daysBefore"
              name="daysBefore"
              label="How early should we remind you?"
              hint="Choose one or more days. A reminder is also sent automatically on the expiry day."
              defaultDays={days}
              onChange={(next) => {
                setDays(next);
                setEdited(true);
              }}
            />
          </section>
        )}
        <section className={styles.section}>
          <h2>What time should we send them?</h2>
          <p>
            This time applies to all reminders except the one on the expiry day, which is always sent
            at 12:00 am, as that day begins.
          </p>
          <ReminderTimeField value={time} onChange={setTime} />
        </section>
        <section className={styles.section}>
          <AfterExpirySwitch checked={afterExpiry} onChange={setAfterExpiry} />
        </section>
        <div className={styles.footer}>
          {state.errors.length > 0 && !pending && (
            <Alert severity="error">
              {state.errors.map((error) => (
                <div key={error}>{error}</div>
              ))}
            </Alert>
          )}
          {/* Always on the page, so that screen readers announce what appears in it. */}
          <div role="status">
            {state.saved && !edited && !pending && (
              <Alert severity="success" role="presentation">
                Changes saved.
              </Alert>
            )}
          </div>
          <Button type="submit" variant="contained" size="large" loading={pending} loadingPosition="start">
            {pending ? "Saving…" : submitLabel}
          </Button>
        </div>
      </form>
      {service && (
        <ReminderSchedule
          service={service}
          serviceHref={serviceHref}
          daysLeft={daysLeft}
          days={days}
          time={time}
          afterExpiry={afterExpiry}
        />
      )}
    </div>
  );
}
