"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import type { Project } from "@/lib/api";
import { decryptPassword, UNREADABLE_PASSWORD } from "@/lib/password-key";
import { sendChange } from "@/lib/send-change";

const send = (
  method: "POST" | "PATCH",
  path: string,
  body: Record<string, string>,
) => sendChange<Project>(method, path, body, "/admin/projects");

async function save(
  path: string,
  body: Record<string, string>,
): Promise<FormState> {
  const result = await send("PATCH", path, body);
  // No values, so the form shows what the API stored, such as a trimmed name.
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function createProject(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  const values = {
    projectName: field(form, "projectName"),
    name: field(form, "name"),
    email: field(form, "email"),
  };
  const password = await decryptPassword(form);
  if (password === null) return { errors: [UNREADABLE_PASSWORD], values };
  const result = await send("POST", "/projects", { ...values, password });
  if ("errors" in result) return result;
  redirect(`/admin/projects/${result.id}`);
}

export async function updateProject(
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return save(`/projects/${encodeURIComponent(id)}`, {
    name: field(form, "name"),
  });
}

export async function updateProjectUser(
  projectId: string,
  userId: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return save(
    `/projects/${encodeURIComponent(projectId)}/users/${encodeURIComponent(userId)}`,
    {
      name: field(form, "name"),
      email: field(form, "email"),
    },
  );
}
