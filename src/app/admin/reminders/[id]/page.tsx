import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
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
      <Breadcrumbs home="/admin" parent={{ href: "/admin/reminders", label: "Reminders" }} current={project.name} />
      <p className={styles.project}>Project: {project.name}</p>
      <h1>Reminder settings</h1>
      <p className={styles.intro}>
        The time and the reminders after expiry apply to every service in this project. Each service has its own days.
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
