import type { Metadata } from "next";
import { FilteredServices } from "@/app/dashboard/services/filtered-services";
import styles from "@/components/page.module.css";
import { api, type Project, type ServiceRecord } from "@/lib/api";
import { toServiceRows } from "@/lib/service-rows";
import { getSessionToken, requireSuperadmin } from "@/lib/session";

export const metadata: Metadata = { title: "Services | Renewal Radar" };

/** The services of every project, soonest expiry first. */
export default async function AdminServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireSuperadmin();
  const token = await getSessionToken();
  const projects = await api<Project[]>("/projects", { token });
  // The API only lists services one project at a time.
  const lists = await Promise.all(
    projects.map(async ({ id, name }) =>
      toServiceRows(await api<ServiceRecord[]>(`/projects/${id}/records`, { token })).map((service) => ({
        ...service,
        projectName: name,
        href: `/admin/projects/${id}/services/${service.id}`,
      })),
    ),
  );
  const services = lists.flat().sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const { show } = await searchParams;

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>Services</h1>
          <p>{services.length === 1 ? "1 service" : `${services.length} services`} across all projects.</p>
        </div>
      </div>
      {services.length === 0 ? (
        <div className={`${styles.panel} ${styles.empty}`}>
          <h2>No services yet</h2>
          <p>A service appears here when it is added to a project.</p>
        </div>
      ) : (
        <FilteredServices services={services} show={show} path="/admin/services" />
      )}
    </>
  );
}
