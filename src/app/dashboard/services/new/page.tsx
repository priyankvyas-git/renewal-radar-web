import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/page.module.css";
import { requireProjectAccount } from "@/lib/session";
import { addService } from "../actions";
import { ServiceForm } from "../service-form";

export const metadata: Metadata = { title: "Add service | Renewal Radar" };

export default async function AddServicePage() {
  const { project } = await requireProjectAccount();

  return (
    <>
      <Link href="/dashboard" className={styles.back}>← All services</Link>
      <h1>Add a service</h1>
      <p className={styles.intro}>It will be added to {project.name}.</p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ServiceForm action={addService} />
      </section>
    </>
  );
}
