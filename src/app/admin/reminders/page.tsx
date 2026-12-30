import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/page.module.css";
import { api, type Project } from "@/lib/api";
import { getSessionToken, requireSuperadmin } from "@/lib/session";

export const metadata: Metadata = { title: "Reminders | Renewal Radar" };

export default async function AdminRemindersPage() {
  await requireSuperadmin();
  const projects = await api<Project[]>("/projects", { token: await getSessionToken() });

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>Reminders</h1>
          <p>
            When each project’s reminders are sent, at 10:00 am India time. One is always sent on the expiry day.
          </p>
        </div>
      </div>
      <div className={styles.panel}>
        {projects.length === 0 ? (
          <div className={styles.empty}>
            <h2>No projects yet</h2>
            <p>Each project’s reminder settings appear here.</p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Before expiry</th>
                <th scope="col">After expiry</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {projects.map(({ id, name, reminderSettings: { daysBefore, remindAfterExpiry } }) => (
                <tr key={id}>
                  <th scope="row">{name}</th>
                  <td>
                    {daysBefore.join(", ")} {daysBefore.length === 1 && daysBefore[0] === 1 ? "day" : "days"} before
                  </td>
                  <td>{remindAfterExpiry ? "Every day until renewed" : "No reminders"}</td>
                  <td>
                    <Link href={`/admin/reminders/${id}`} aria-label={`Edit reminders for ${name}`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
