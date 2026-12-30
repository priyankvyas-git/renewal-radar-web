import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/app-header";
import { Form } from "@/components/form";
import styles from "@/components/page.module.css";
import { api, type ReminderSettings } from "@/lib/api";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { updateReminders } from "./actions";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

export default async function RemindersPage() {
  const account = await requireProjectAccount();
  const settings = await api<ReminderSettings>("/reminder-settings", { token: await getSessionToken() });

  return (
    <>
      <AppHeader email={account.email} />
      <main className={styles.main}>
        <Link href="/dashboard" className={styles.back}>← All services</Link>
        <h1>Reminder settings</h1>
        <p className={styles.intro}>These apply to every service in {account.project.name}. Reminders are sent at 10:00 am India time.</p>
        <section className={`${styles.panel} ${styles.edit}`}>
          <Form
            action={updateReminders}
            submitLabel="Save settings"
            pendingLabel="Saving…"
            fields={[
              {
                name: "daysBefore",
                label: "Days before expiry",
                autoComplete: "off",
                defaultValue: settings.daysBefore.join(", "),
                hint: "Separate the days with commas, such as 15, 7, 1. A reminder is also sent on the expiry day.",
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
        </section>
      </main>
    </>
  );
}
