import { Form, type FormState } from "@/components/form";
import styles from "@/components/page.module.css";
import type { Project, ServiceRecordDetail } from "@/lib/api";
import { earliestExpiry, formatDate } from "@/lib/format-date";
import { formatRupees } from "@/lib/rupees";
import { serviceStatus } from "@/lib/service-status";
import { ServiceForm } from "./service-form";
import { StatusSwitch } from "./status-switch";

/** The day after a plain calendar date, such as "2027-04-01". */
const dayAfter = (date: string) => new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);

/** A renewal has to move the expiry date forward, and far enough from today. */
const earliestRenewal = (expiryDate: string) => [dayAfter(expiryDate), earliestExpiry()].sort()[1];

/** Everything on a service's own page. The superadmin's page also passes the `project` the service belongs to. */
export function ServiceEditor({
  service,
  project,
  update,
  renew,
  toggle,
  send,
}: {
  service: ServiceRecordDetail;
  project?: Project;
  update: (state: FormState, form: FormData) => Promise<FormState>;
  /** Moves the expiry date forward and keeps what was paid. */
  renew: (state: FormState, form: FormData) => Promise<FormState>;
  /** Makes an active service inactive, or the other way round. */
  toggle: () => Promise<FormState>;
  send: () => Promise<FormState>;
}) {
  const status = serviceStatus(service);
  const canSend = service.isActive && service.recipients.length > 0;
  return (
    <>
      <div className={`${styles.heading} ${styles.withActions}`}>
        <div>
          <h1>{service.name}</h1>
          <p>{service.itemType}, expires {formatDate(service.expiryDate)}</p>
        </div>
        <div className={`${styles.panel} ${styles.quickActions}`}>
          <div className={styles.quickButtons}>
            <StatusSwitch name={service.name} isActive={service.isActive} label={status} toggle={toggle} />
            {canSend && (
              <Form
                action={send}
                fields={[]}
                submitLabel="Send reminder now"
                submitVariant="outlined"
                pendingLabel="Sending…"
                savedLabel="Reminder sent."
              />
            )}
          </div>
          <p>
            {status === "Draft" && "A draft until it has reminder days and a reminder email. "}
            {!service.isActive &&
              "No reminders are sent while inactive, and missed ones are not sent later."}
            {canSend &&
              `The reminder goes to ${new Intl.ListFormat("en-GB").format(service.recipients)}. Save any changes first.`}
            {canSend &&
              service.lastManualReminderAt &&
              ` Last sent on ${formatDate(service.lastManualReminderAt)}.`}
          </p>
        </div>
      </div>
      <div className={`${styles.pair} ${styles.mainAndSide}`}>
        <div className={styles.stack}>
          <section className={`${styles.panel} ${styles.edit}`}>
            <ServiceForm action={update} service={service} project={project} />
          </section>
          {service.history.length > 0 && (
            <section className={`${styles.panel} ${styles.edit}`}>
              <h2>Expiry date history</h2>
              <ul className={styles.history}>
                {service.history.map((change) => (
                  <li key={change.id}>
                    {formatDate(change.previousExpiryDate)} changed to {formatDate(change.newExpiryDate)} on{" "}
                    {formatDate(change.changedAt)}
                    {change.amountPaid !== null && `, paid ${formatRupees(change.amountPaid)}`}
                    {change.invoiceNumber && `, invoice ${change.invoiceNumber}`}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className={styles.stack}>
          <section className={`${styles.panel} ${styles.edit}`}>
            <h2>Mark as renewed</h2>
            <p className={styles.reminders}>
              Use this once the renewal is paid. The current expiry date, {formatDate(service.expiryDate)}, is kept in the
              history. Save any other changes first.
              {service.oneTimeReminderDate && " The extra reminder is cleared, because it was for the current expiry date."}
            </p>
            {service.renewalUrl && (
              <p className={styles.link}>
                <a href={service.renewalUrl} target="_blank" rel="noopener noreferrer">
                  Open the renewal page (new tab)
                </a>
              </p>
            )}
            <Form
              action={renew}
              fields={[
                {
                  name: "expiryDate",
                  label: "New expiry date",
                  type: "date",
                  min: earliestRenewal(service.expiryDate),
                  max: "2099-12-31",
                  autoComplete: "off",
                },
                {
                  name: "issueDate",
                  label: "New issue date",
                  type: "date",
                  min: "2000-01-01",
                  max: "2099-12-31",
                  optional: true,
                  autoComplete: "off",
                  hint: "Leave empty to keep the current one.",
                },
                {
                  name: "amountPaid",
                  label: "Amount paid in ₹",
                  optional: true,
                  autoComplete: "off",
                  inputMode: "decimal",
                  maxLength: 20,
                  hint: service.renewalCost === null ? undefined : `Expected cost: ${formatRupees(service.renewalCost)}`,
                },
                { name: "invoiceNumber", label: "Invoice number", optional: true, autoComplete: "off", maxLength: 100 },
              ]}
              submitLabel="Mark as renewed"
              pendingLabel="Saving…"
              savedLabel="Marked as renewed."
            />
          </section>
        </div>
      </div>
    </>
  );
}
