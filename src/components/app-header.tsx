import { logout } from "@/app/(auth)/actions";
import { Brand } from "./brand";
import styles from "./app-header.module.css";

export function AppHeader({ email }: { email: string }) {
  return (
    <header className={styles.header}>
      <Brand href="/dashboard" />
      <div className={styles.account}>
        <span>{email}</span>
        <form action={logout}>
          <button type="submit" className="button secondary">Log out</button>
        </form>
      </div>
    </header>
  );
}
