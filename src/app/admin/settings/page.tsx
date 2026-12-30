import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/change-password-form";
import styles from "@/components/page.module.css";
import { requireSuperadmin } from "@/lib/session";

export const metadata: Metadata = { title: "Settings | Renewal Radar" };

export default async function SettingsPage() {
  await requireSuperadmin();

  return (
    <>
      <h1>Settings</h1>
      <p className={styles.intro}>Manage your superadmin account.</p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <h2>Change password</h2>
        <ChangePasswordForm />
      </section>
    </>
  );
}
