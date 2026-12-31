import type { Metadata } from "next";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { api, type ReminderSettings } from "@/lib/api";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { updateReminders } from "./actions";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

export default async function RemindersPage() {
  const account = await requireProjectAccount();
  const settings = await api<ReminderSettings>("/reminder-settings", { token: await getSessionToken() });

  return (
    <>
      <p className={styles.project}>Project: {account.project.name}</p>
      <h1>Reminder settings</h1>
      <p className={styles.intro}>
        The time and the reminders after expiry apply to every service in this project. Each service has its own days.
      </p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ReminderSettingsForm settings={settings} action={updateReminders} />
      </section>
    </>
  );
}
