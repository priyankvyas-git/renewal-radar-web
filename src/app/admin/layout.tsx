import { AppHeader } from "@/components/app-header";
import { requireSuperadmin } from "@/lib/session";
import styles from "@/components/page.module.css";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireSuperadmin();

  return (
    <>
      <AppHeader email={account.email} />
      <main className={styles.main}>{children}</main>
    </>
  );
}
