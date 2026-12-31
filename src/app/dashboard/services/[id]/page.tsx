import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { getService } from "@/lib/get-service";
import { requireProjectAccount } from "@/lib/session";
import { renewService, sendReminder, setServiceActive, updateService } from "../actions";
import { ServiceEditor } from "../service-editor";

export const metadata: Metadata = { title: "Edit service | Renewal Radar" };

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireProjectAccount();
  const service = await getService("/records", (await params).id);

  return (
    <>
      <Breadcrumbs home="/dashboard" parent={{ href: "/dashboard/services", label: "Services" }} current={service.name} />
      <ServiceEditor
        service={service}
        update={updateService.bind(null, service.id)}
        renew={renewService.bind(null, service.id)}
        toggle={setServiceActive.bind(null, service.id, !service.isActive)}
        send={sendReminder.bind(null, service.id)}
      />
    </>
  );
}
