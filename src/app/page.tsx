import Link from "next/link";
import { Brand } from "@/components/brand";
import { Radar } from "@/components/radar";
import styles from "./home.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <header>
        <Brand />
      </header>
      <main className={styles.hero}>
        <div>
          <h1>Keep every renewal on your radar.</h1>
          <p>Track domains, servers, SSL certificates and more, and get reminded before they expire.</p>
          <nav className={styles.actions} aria-label="Account">
            <Link href="/signup" className="button">Create a project account</Link>
            <Link href="/login" className="button secondary">Log in</Link>
          </nav>
        </div>
        <Radar />
      </main>
    </div>
  );
}
