"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { saveRenewal, saveService, saveServiceReminders, saveServiceStatus, sendServiceReminder } from "@/lib/save-service";

// The API allows these paths for the superadmin only.
const projectPath = (projectId: string) => `/projects/${encodeURIComponent(projectId)}`;
const servicePath = (projectId: string, id: string) => `${projectPath(projectId)}/records/${encodeURIComponent(id)}`;

/** Saves the details straight away, so that they are kept as a draft if the reminder is never set in the next step. */
export async function addProjectService(projectId: string, _state: FormState, form: FormData): Promise<FormState> {
  const result = await saveService("POST", `${projectPath(projectId)}/records`, "/admin", form);
  if (!result.id) return result;
  redirect(`/admin${projectPath(projectId)}/services/${result.id}/reminders?new=1`);
}

/** The second step of adding a service. */
export async function finishProjectService(
  projectId: string,
  id: string,
  state: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await updateProjectServiceReminders(projectId, id, state, form);
  if (!result.saved) return result;
  redirect(`/admin${projectPath(projectId)}`);
}

export async function updateProjectService(
  projectId: string,
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await saveService("PATCH", servicePath(projectId, id), "/admin", form);
  if (!result.saved) return result;
  redirect(`/admin${projectPath(projectId)}`);
}

export async function updateProjectServiceReminders(
  projectId: string,
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return saveServiceReminders(servicePath(projectId, id), "/admin", form);
}

export async function renewProjectService(
  projectId: string,
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return saveRenewal(servicePath(projectId, id), "/admin", form);
}

export async function setProjectServiceActive(projectId: string, id: string, isActive: boolean): Promise<FormState> {
  return saveServiceStatus(servicePath(projectId, id), "/admin", isActive);
}

export async function sendProjectServiceReminder(projectId: string, id: string): Promise<FormState> {
  return sendServiceReminder(servicePath(projectId, id), "/admin");
}
