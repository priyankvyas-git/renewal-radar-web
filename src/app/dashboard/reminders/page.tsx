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
      <h1>Reminder settings</h1>
      <p className={styles.intro}>These apply to every service in {account.project.name}. Reminders are sent at 10:00 am India time.</p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ReminderSettingsForm settings={settings} action={updateReminders} />
      </section>
    </>
  );
}
