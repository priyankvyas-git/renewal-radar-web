"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import type { ServiceRecordDetail } from "@/lib/api";
import { sendChange } from "@/lib/send-change";
import { splitList } from "@/lib/split-list";

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

async function save(method: "POST" | "PATCH", path: string, form: FormData): Promise<FormState> {
  const values = {
    name: field(form, "name"),
    itemType: field(form, "itemType"),
    expiryDate: field(form, "expiryDate"),
    recipients: field(form, "recipients"),
    oneTimeReminderDate: field(form, "oneTimeReminderDate"),
    notes: field(form, "notes"),
  };
  const result = await sendChange<ServiceRecordDetail>(
    method,
    path,
    { ...values, recipients: splitList(values.recipients) },
    "/dashboard",
    values,
  );
  if ("errors" in result) return result;
  redirect("/dashboard/services");
}

export async function addService(_state: FormState, form: FormData): Promise<FormState> {
  return save("POST", "/records", form);
}

export async function updateService(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return save("PATCH", `/records/${encodeURIComponent(id)}`, form);
}

/** An inactive service stays listed but sends no reminders. */
export async function setServiceActive(id: string, isActive: boolean): Promise<FormState> {
  const result = await sendChange<ServiceRecordDetail>(
    "PATCH",
    `/records/${encodeURIComponent(id)}/status`,
    { isActive },
    "/dashboard",
    {},
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

/** Emails a reminder to the service's saved recipients straight away. */
export async function sendReminder(id: string): Promise<FormState> {
  const result = await sendChange<ServiceRecordDetail>(
    "POST",
    `/records/${encodeURIComponent(id)}/send-reminder`,
    {},
    "/dashboard",
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}
