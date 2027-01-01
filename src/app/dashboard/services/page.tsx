import Button from "@mui/material/Button";
import type { Metadata } from "next";
import styles from "@/components/page.module.css";
import { api, type ServiceRecord } from "@/lib/api";
import { toServiceRows } from "@/lib/service-rows";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { FilteredServices } from "./filtered-services";

export const metadata: Metadata = { title: "Services | Renewal Radar" };

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { project } = await requireProjectAccount();
  const services = toServiceRows(await api<ServiceRecord[]>("/records", { token: await getSessionToken() }));
  const { show } = await searchParams;

  return (
    <>
      <p className={styles.project}>Project: {project.name}</p>
      <div className={styles.heading}>
        <div>
          <h1>Services</h1>
          <p>{services.length === 1 ? "1 service" : `${services.length} services`}</p>
        </div>
        <Button href="/dashboard/services/new" variant="contained" size="large">
          Add service
        </Button>
      </div>
      {services.length === 0 ? (
        <div className={`${styles.panel} ${styles.empty}`}>
          <h2>No services yet</h2>
          <p>Add a domain, server, SSL certificate or anything else that expires.</p>
        </div>
      ) : (
        <FilteredServices services={services} show={show} path="/dashboard/services" />
      )}
    </>
  );
}
