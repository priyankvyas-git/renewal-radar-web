import type { Metadata } from "next";
import { AddServiceSteps } from "@/app/dashboard/services/add-service-steps";
import { ServiceForm } from "@/app/dashboard/services/service-form";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { getProject } from "@/lib/get-project";
import { requireSuperadmin } from "@/lib/session";
import { addProjectService } from "../actions";

export const metadata: Metadata = { title: "Add service | Renewal Radar" };

export default async function AddProjectServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireSuperadmin();
  const project = await getProject((await params).id);

  return (
    <>
      <Breadcrumbs
        home="/admin"
        parent={[
          { href: "/admin/projects", label: "Projects" },
          { href: `/admin/projects/${project.id}`, label: project.name },
        ]}
        current="Add service"
      />
      <h1>Add a service</h1>
      <p className={styles.intro}>It will be added to {project.name}, and saved as a draft until its reminder is set in the next step.</p>
      <AddServiceSteps current={1} />
      <section className={`${styles.panel} ${styles.edit} ${styles.wide}`}>
        <ServiceForm action={addProjectService.bind(null, project.id)} project={project} />
      </section>
    </>
  );
}
