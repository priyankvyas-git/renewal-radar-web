import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { api, ApiError, type ServiceRecordDetail } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { getSessionToken, requireProjectAccount } from "@/lib/session";
import { Form } from "@/components/form";
import { sendReminder, updateService } from "../actions";
import { ServiceForm } from "../service-form";
import { StatusSwitch } from "../status-switch";

export const metadata: Metadata = { title: "Edit service | Renewal Radar" };

async function getService(id: string) {
  try {
    return await api<ServiceRecordDetail>(`/records/${encodeURIComponent(id)}`, { token: await getSessionToken() });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  await requireProjectAccount();
  const service = await getService((await params).id);

  return (
    <>
      <Breadcrumbs home="/dashboard" parent={{ href: "/dashboard/services", label: "Services" }} current={service.name} />
      <h1>{service.name}</h1>
      <p className={styles.intro}>{service.itemType}, expires {formatDate(service.expiryDate)}</p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <h2>Status</h2>
        <p className={styles.reminders}>
          {service.isActive
            ? "Turn this off to stop all reminders for this service."
            : "No reminders are sent for this service. Any missed while it is off are not sent later."}
        </p>
        <StatusSwitch id={service.id} name={service.name} isActive={service.isActive} />
      </section>
      <section className={`${styles.panel} ${styles.edit}`}>
        <ServiceForm action={updateService.bind(null, service.id)} service={service} />
      </section>
      <section className={`${styles.panel} ${styles.edit}`}>
        <h2>Send a reminder now</h2>
        {!service.isActive ? (
          <p className={styles.reminders}>Make this service active first.</p>
        ) : service.recipients.length > 0 ? (
          <>
            <p className={styles.reminders}>
              Emails {new Intl.ListFormat("en-GB").format(service.recipients)} straight away. Save any changes above first.
              {service.lastManualReminderAt && ` Last sent this way on ${formatDate(service.lastManualReminderAt)}.`}
            </p>
            <Form
              action={sendReminder.bind(null, service.id)}
              fields={[]}
              submitLabel="Send now"
              pendingLabel="Sending…"
              savedLabel="Reminder sent."
            />
          </>
        ) : (
          <p className={styles.reminders}>Add a reminder email above and save the service first.</p>
        )}
      </section>
      {service.history.length > 0 && (
        <section className={`${styles.panel} ${styles.edit}`}>
          <h2>Expiry date history</h2>
          <ul className={styles.history}>
            {service.history.map((change) => (
              <li key={change.id}>
                {formatDate(change.previousExpiryDate)} changed to {formatDate(change.newExpiryDate)} on{" "}
                {formatDate(change.changedAt)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
