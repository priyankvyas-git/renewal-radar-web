import { AppHeader } from "@/components/app-header";
import styles from "@/components/page.module.css";
import { requireProjectAccount } from "@/lib/session";

export default async function ServicesLayout({ children }: { children: React.ReactNode }) {
  const account = await requireProjectAccount();

  return (
    <>
      <AppHeader email={account.email} />
      <main className={styles.main}>{children}</main>
    </>
  );
}
