import "server-only";
import type { FormState } from "@/components/form";
import { redirect } from "next/navigation";
import { api, ApiError, UNREACHABLE, type ReminderSettings, type ServiceRecordDetail } from "./api";
import { parseRupees } from "./rupees";
import { sendChange } from "./send-change";
import { getSessionToken } from "./session";
import { splitList } from "./split-list";

/** Text that isn't an amount is sent as it is, so that the API refuses it instead of it being lost. */
const rupees = (text: string) => {
  const amount = parseRupees(text);
  return amount === undefined ? text : amount;
};

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

const reminderSettings = (form: FormData): ReminderSettings => ({
  reminderTime: field(form, "reminderTime"),
  remindAfterExpiry: field(form, "remindAfterExpiry") === "on",
});

/** Adds or changes a service, then refreshes every page under `refresh`. Returns its `id`, or what to show if it fails. */
export async function saveService(
  method: "POST" | "PATCH",
  path: string,
  refresh: string,
  form: FormData,
): Promise<FormState & { id?: string }> {
  // One entry for each selected day. The box for typing another day is usually empty. A form without the day picker has
  // none, which leaves the days as they are, or adds the service without any.
  const daysBefore = form.getAll("daysBefore").filter(Boolean);
  const values = {
    name: field(form, "name"),
    itemType: field(form, "itemType"),
    expiryDate: field(form, "expiryDate"),
    recipients: field(form, "recipients"),
    oneTimeReminderDate: field(form, "oneTimeReminderDate"),
    notes: field(form, "notes"),
    provider: field(form, "provider"),
    issueDate: field(form, "issueDate"),
    responsibleEmail: field(form, "responsibleEmail"),
    renewalCost: field(form, "renewalCost"),
    renewalUrl: field(form, "renewalUrl"),
  };
  const result = await sendChange<ServiceRecordDetail>(
    method,
    path,
    {
      ...values,
      recipients: splitList(values.recipients),
      daysBefore: daysBefore.length > 0 ? daysBefore.map(Number) : undefined,
      ...(form.has("reminderTime") && reminderSettings(form)),
      renewalCost: rupees(values.renewalCost),
    },
    refresh,
    values,
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true, id: result.id };
}

/** Changes only when the service's reminders are sent. `path` is the service's own. */
export async function saveServiceReminders(path: string, refresh: string, form: FormData): Promise<FormState> {
  let service: ServiceRecordDetail;
  try {
    service = await api<ServiceRecordDetail>(path, { token: await getSessionToken() });
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");
      return { errors: error.messages, values: {} };
    }
    console.error("Could not reach the API", error);
    return { errors: [UNREACHABLE], values: {} };
  }
  // The API needs these with every change, and clears the other reminder date without it. It keeps whatever is left out.
  const { name, itemType, expiryDate, recipients, oneTimeReminderDate } = service;
  const result = await sendChange<ServiceRecordDetail>(
    "PATCH",
    path,
    {
      name,
      itemType,
      expiryDate,
      recipients,
      oneTimeReminderDate,
      daysBefore: form.getAll("daysBefore").map(Number),
      ...reminderSettings(form),
    },
    refresh,
    {},
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

/** Moves the expiry date forward and keeps what was paid. `path` is the service's own. */
export async function saveRenewal(path: string, refresh: string, form: FormData): Promise<FormState> {
  const values = {
    expiryDate: field(form, "expiryDate"),
    issueDate: field(form, "issueDate"),
    amountPaid: field(form, "amountPaid"),
    invoiceNumber: field(form, "invoiceNumber"),
  };
  const result = await sendChange<ServiceRecordDetail>(
    "POST",
    `${path}/renew`,
    { ...values, amountPaid: rupees(values.amountPaid) },
    refresh,
    values,
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

/** An inactive service stays listed but sends no reminders. `path` is the service's own. */
export async function saveServiceStatus(path: string, refresh: string, isActive: boolean): Promise<FormState> {
  const result = await sendChange<ServiceRecordDetail>("PATCH", `${path}/status`, { isActive }, refresh, {});
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

/** Emails a reminder to the service's saved recipients straight away. `path` is the service's own. */
export async function sendServiceReminder(path: string, refresh: string): Promise<FormState> {
  const result = await sendChange<ServiceRecordDetail>("POST", `${path}/send-reminder`, {}, refresh);
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}
