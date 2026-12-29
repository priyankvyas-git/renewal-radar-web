import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { Radar } from "@/components/radar";
import { getAccount } from "@/lib/session";
import styles from "./auth.module.css";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getAccount()) redirect("/dashboard");

  return (
    <div className={styles.page}>
      <aside className={styles.aside}>
        <Radar />
        <p>See what’s expiring before it does.</p>
      </aside>
      <main className={styles.content}>
        <Brand />
        <div className={styles.card}>{children}</div>
      </main>
    </div>
  );
}
