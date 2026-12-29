import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { requireAccount } from "@/lib/session";
import styles from "./dashboard.module.css";

export const metadata: Metadata = { title: "Dashboard | Renewal Radar" };

/** A steady colour per project, so two workspaces are easy to tell apart. The project ID is the exact identifier. */
function projectColour(id: string) {
  return `hsl(${parseInt(id.slice(0, 8), 16) % 360} 55% 28%)`;
}

export default async function DashboardPage() {
  const account = await requireAccount();
  const { project } = account;
  // Only the superadmin has no project.
  if (!project) redirect("/admin/projects");

  return (
    <>
      <AppHeader email={account.email} />
      <main className={styles.main}>
        <p className={styles.welcome}>Welcome, {account.name}.</p>
        <section className={styles.workspace} style={{ borderTopColor: projectColour(project.id) }}>
          <div className={styles.identity}>
            <span className={styles.badge} style={{ background: projectColour(project.id) }} aria-hidden="true">
              {[...project.name][0].toUpperCase()}
            </span>
            <div>
              <h1>{project.name}</h1>
              <p>Project ID: <code>{project.id}</code></p>
            </div>
          </div>
          <div className={styles.privacy}>
            <h2>Private to this project</h2>
            <p>
              Other projects can’t see this project’s accounts or records, and you can’t see theirs. Only the Renewal
              Radar superadmin can access every project.
            </p>
          </div>
        </section>
        <section className={styles.empty}>
          <h2>No renewal records yet</h2>
          <p>Domains, servers and SSL certificates will appear here with their expiry dates.</p>
        </section>
      </main>
    </>
  );
}
