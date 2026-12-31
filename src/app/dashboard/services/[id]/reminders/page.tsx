import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import { api, type ReminderSettings } from "@/lib/api";
import { getService } from "@/lib/get-service";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { updateServiceReminders } from "../../actions";

export const metadata: Metadata = { title: "Reminder settings | Renewal Radar" };

/** A service's own reminder days, with the settings it shares with the rest of its project. */
export default async function ServiceRemindersPage({ params }: { params: Promise<{ id: string }> }) {
  const { project } = await requireProjectAccount();
  const { id } = await params;
  const [service, settings] = await Promise.all([
    getService("/records", id),
    api<ReminderSettings>("/reminder-settings", { token: await getSessionToken() }),
  ]);

  return (
    <>
      <Breadcrumbs
        home="/dashboard"
        parent={[
          { href: "/dashboard/services", label: "Services" },
          { href: `/dashboard/services/${service.id}`, label: service.name },
        ]}
        current="Reminder settings"
      />
      <h1>Reminder settings</h1>
      <p className={styles.intro}>
        The days are only for {service.name}. The time and the reminders after expiry apply to every service in {project.name}.
      </p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ReminderSettingsForm
          settings={settings}
          daysBefore={service.daysBefore}
          action={updateServiceReminders.bind(null, service.id)}
        />
      </section>
    </>
  );
}
