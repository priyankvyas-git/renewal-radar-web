import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { getProject } from "@/lib/get-project";
import { requireSuperadmin } from "@/lib/session";
import { updateProjectReminders } from "../actions";

export const metadata: Metadata = { title: "Edit reminders | Renewal Radar" };

export default async function EditRemindersPage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperadmin();
  const project = await getProject((await params).id);

  return (
    <>
      <Link href="/admin/reminders" className={styles.back}>← All reminders</Link>
      <h1>Reminder settings</h1>
      <p className={styles.intro}>
        These apply to every service in {project.name}. Reminders are sent at 10:00 am India time.
      </p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ReminderSettingsForm
          settings={project.reminderSettings}
          action={updateProjectReminders.bind(null, project.id)}
        />
      </section>
    </>
  );
}
