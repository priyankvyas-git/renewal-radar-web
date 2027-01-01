"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { saveRenewal, saveService, saveServiceReminders, saveServiceStatus, sendServiceReminder } from "@/lib/save-service";

const servicePath = (id: string) => `/records/${encodeURIComponent(id)}`;

/** Saves the details straight away, so that they are kept as a draft if the reminder is never set in the next step. */
export async function addService(_state: FormState, form: FormData): Promise<FormState> {
  const result = await saveService("POST", "/records", "/dashboard", form);
  if (!result.id) return result;
  redirect(`/dashboard/services/${result.id}/reminders?new=1`);
}

/** The second step of adding a service. */
export async function finishService(id: string, state: FormState, form: FormData): Promise<FormState> {
  const result = await updateServiceReminders(id, state, form);
  if (!result.saved) return result;
  redirect("/dashboard/services");
}

export async function updateService(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const result = await saveService("PATCH", servicePath(id), "/dashboard", form);
  if (!result.saved) return result;
  redirect("/dashboard/services");
}

export async function updateServiceReminders(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return saveServiceReminders(servicePath(id), "/dashboard", form);
}

export async function renewService(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return saveRenewal(servicePath(id), "/dashboard", form);
}

export async function setServiceActive(id: string, isActive: boolean): Promise<FormState> {
  return saveServiceStatus(servicePath(id), "/dashboard", isActive);
}

export async function sendReminder(id: string): Promise<FormState> {
  return sendServiceReminder(servicePath(id), "/dashboard");
}
