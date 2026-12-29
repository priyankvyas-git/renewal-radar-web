"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { api, ApiError, UNREACHABLE, type Project } from "@/lib/api";
import { getSessionToken } from "@/lib/session";

/** Sends a change to the API, which allows it only for the superadmin. Returns the project, or what to show in the form. */
async function send(method: "POST" | "PATCH", path: string, body: Record<string, string>): Promise<Project | FormState> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  try {
    const project = await api<Project>(path, { method, body, token });
    revalidatePath("/admin/projects", "layout");
    return project;
  } catch (error) {
    const { password: _password, ...values } = body;
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");
      return { errors: error.messages, values };
    }
    console.error("Could not reach the API", error);
    return { errors: [UNREACHABLE], values };
  }
}

async function save(path: string, body: Record<string, string>): Promise<FormState> {
  const result = await send("PATCH", path, body);
  // No values, so the form shows what the API stored, such as a trimmed name.
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function createProject(_state: FormState, form: FormData): Promise<FormState> {
  const result = await send("POST", "/projects", {
    projectName: field(form, "projectName"),
    name: field(form, "name"),
    email: field(form, "email"),
    password: field(form, "password"),
  });
  if ("errors" in result) return result;
  redirect(`/admin/projects/${result.id}`);
}

export async function updateProject(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return save(`/projects/${encodeURIComponent(id)}`, { name: field(form, "name") });
}

export async function updateProjectUser(
  projectId: string,
  userId: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return save(`/projects/${encodeURIComponent(projectId)}/users/${encodeURIComponent(userId)}`, {
    name: field(form, "name"),
    email: field(form, "email"),
  });
}
