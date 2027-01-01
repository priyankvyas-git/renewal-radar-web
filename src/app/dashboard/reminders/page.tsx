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
      <h1>Default reminder settings</h1>
      <p className={styles.intro}>
        New services in this project start with these. Services already added keep their own settings.
      </p>
      <ReminderSettingsForm settings={settings} action={updateReminders} />
    </>
  );
}
