import type { Metadata } from "next";
import { ServiceEditor } from "@/app/dashboard/services/service-editor";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getProject } from "@/lib/get-project";
import { getService } from "@/lib/get-service";
import { requireSuperadmin } from "@/lib/session";
import {
  renewProjectService,
  sendProjectServiceReminder,
  setProjectServiceActive,
  updateProjectService,
} from "../actions";

export const metadata: Metadata = { title: "Edit service | Renewal Radar" };

export default async function EditProjectServicePage({
  params,
}: {
  params: Promise<{ id: string; serviceId: string }>;
}) {
  await requireSuperadmin();
  const { id, serviceId } = await params;
  const project = await getProject(id);
  const service = await getService(`/projects/${project.id}/records`, serviceId);

  return (
    <>
      <Breadcrumbs
        home="/admin"
        parent={[
          { href: "/admin/projects", label: "Projects" },
          { href: `/admin/projects/${project.id}`, label: project.name },
        ]}
        current={service.name}
      />
      <ServiceEditor
        service={service}
        project={project}
        update={updateProjectService.bind(null, project.id, service.id)}
        renew={renewProjectService.bind(null, project.id, service.id)}
        toggle={setProjectServiceActive.bind(null, project.id, service.id, !service.isActive)}
        send={sendProjectServiceReminder.bind(null, project.id, service.id)}
      />
    </>
  );
}
