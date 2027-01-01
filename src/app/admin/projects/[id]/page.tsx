import type { Metadata } from "next";
import Link from "next/link";
import { ServicesTable } from "@/app/dashboard/services/services-table";
import { Form } from "@/components/form";
import { api, type ServiceRecord } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { getProject } from "@/lib/get-project";
import { toServiceRows } from "@/lib/service-rows";
import { getSessionToken, requireSuperadmin } from "@/lib/session";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { updateProject, updateProjectUser } from "../actions";

export const metadata: Metadata = { title: "Edit project | Renewal Radar" };

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSuperadmin();
  const project = await getProject((await params).id);
  const services = toServiceRows(
    await api<ServiceRecord[]>(`/projects/${project.id}/records`, { token: await getSessionToken() }),
  );
  const servicesPath = `/admin/projects/${project.id}/services`;

  return (
    <>
      <Breadcrumbs home="/admin" parent={{ href: "/admin/projects", label: "Projects" }} current={project.name} />
      <div className={styles.heading}>
        <div>
          <h1>{project.name}</h1>
          <p>Created {formatDate(project.createdAt)}</p>
        </div>
        <Link href={`${servicesPath}/new`} className="button">Add service</Link>
      </div>
      <div className={`${styles.pair} ${styles.equalHeight}`}>
        <section className={`${styles.panel} ${styles.edit}`}>
          <h2>Project details</h2>
          <Form
            action={updateProject.bind(null, project.id)}
            submitLabel="Save project"
            pendingLabel="Saving…"
            fields={[
              {
                name: "name",
                label: "Project name",
                nameRule: "letterOrNumber",
                autoComplete: "off",
                defaultValue: project.name,
                minLength: 2,
                maxLength: 80,
              },
            ]}
          />
        </section>
        {project.users.map((user) => (
          <section key={user.id} className={`${styles.panel} ${styles.edit}`}>
            <h2>Account: {user.name}</h2>
            <Form
              action={updateProjectUser.bind(null, project.id, user.id)}
              submitLabel="Save account"
              pendingLabel="Saving…"
              fields={[
                {
                  name: "name",
                  label: "Name",
                  nameRule: "letter",
                  autoComplete: "off",
                  defaultValue: user.name,
                  minLength: 2,
                  maxLength: 80,
                },
                {
                  name: "email",
                  label: "Email",
                  type: "email",
                  autoComplete: "off",
                  defaultValue: user.email,
                  hint: "This person logs in with this email.",
                  maxLength: 100,
                },
              ]}
            />
          </section>
        ))}
      </div>
      <section className={styles.services}>
        <h2>Services ({services.length})</h2>
        {services.length === 0 ? (
          <div className={`${styles.panel} ${styles.empty}`}>
            <p>No services yet. Add a domain, server, SSL certificate or anything else that expires.</p>
          </div>
        ) : (
          <ServicesTable services={services} basePath={servicesPath} />
        )}
      </section>
    </>
  );
}
