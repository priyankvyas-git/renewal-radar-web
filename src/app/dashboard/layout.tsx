import { AppHeader } from "@/components/app-header";
import styles from "@/components/page.module.css";
import { ProjectNav } from "@/components/side-nav";
import nav from "@/components/side-nav.module.css";
import { requireProjectAccount } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = await requireProjectAccount();

  return (
    <div className={nav.page}>
      <AppHeader email={account.email} />
      <div className={nav.shell}>
        <ProjectNav />
        <div>
          <main className={styles.main}>{children}</main>
        </div>
      </div>
    </div>
  );
}
