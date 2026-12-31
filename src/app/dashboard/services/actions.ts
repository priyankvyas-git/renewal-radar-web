"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { saveReminders } from "@/lib/save-reminders";
import { saveReminderDays, saveRenewal, saveService, saveServiceStatus, sendServiceReminder } from "@/lib/save-service";

const servicePath = (id: string) => `/records/${encodeURIComponent(id)}`;

/** What to refill the reminder form with after an error. */
const reminderValues = (form: FormData) => ({
  // One entry for each selected day. The box for typing another day is usually empty.
  daysBefore: form.getAll("daysBefore").filter(Boolean).join(","),
  reminderTime: String(form.get("reminderTime") ?? ""),
  remindAfterExpiry: String(form.get("remindAfterExpiry") ?? ""),
});

/** Saves the project's settings first: saving them twice is harmless, but a retry must not add the service twice. */
export async function addService(_state: FormState, form: FormData): Promise<FormState> {
  const settings = await saveReminders("/reminder-settings", "/dashboard", form);
  if (!settings.saved) return { ...settings, values: reminderValues(form) };
  const result = await saveService("POST", "/records", "/dashboard", form);
  if (!result.saved) return { ...result, values: reminderValues(form) };
  redirect("/dashboard/services");
}

export async function updateService(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const result = await saveService("PATCH", servicePath(id), "/dashboard", form);
  if (!result.saved) return result;
  redirect("/dashboard/services");
}

/** Saves the service's own reminder days, then the settings it shares with the rest of the project. */
export async function updateServiceReminders(id: string, _state: FormState, form: FormData): Promise<FormState> {
  const values = reminderValues(form);
  const daysBefore = form.getAll("daysBefore").filter(Boolean);
  const days = await saveReminderDays(servicePath(id), "/dashboard", daysBefore.map(Number));
  if (!days.saved) return { ...days, values };
  const settings = await saveReminders("/reminder-settings", "/dashboard", form);
  return settings.saved ? settings : { ...settings, values };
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
