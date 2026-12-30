import { AdminNav } from "@/components/side-nav";
import nav from "@/components/side-nav.module.css";
import { AppHeader } from "@/components/app-header";
import styles from "@/components/page.module.css";
import { requireSuperadmin } from "@/lib/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireSuperadmin();

  return (
    <div className={nav.page}>
      <AppHeader email={account.email} />
      <div className={nav.shell}>
        <AdminNav />
        <div>
          <main className={styles.main}>{children}</main>
        </div>
      </div>
    </div>
  );
}
