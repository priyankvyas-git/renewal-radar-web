"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { api, ApiError, UNREACHABLE, type AuthResult } from "@/lib/api";
import { decryptPassword, UNREADABLE_PASSWORD } from "@/lib/password-key";
import { clearSession, getSessionToken, saveSession } from "@/lib/session";

async function authenticate(
  path: string,
  form: FormData,
  values: Record<string, string>,
): Promise<FormState> {
  const password = await decryptPassword(form);
  if (password === null) return { errors: [UNREADABLE_PASSWORD], values };
  let result: AuthResult;
  try {
    result = await api<AuthResult>(path, {
      method: "POST",
      body: { ...values, password },
    });
    await saveSession(result);
  } catch (error) {
    if (error instanceof ApiError) return { errors: error.messages, values };
    console.error("Could not reach the API", error);
    return { errors: [UNREACHABLE], values };
  }
  // Straight to the right page: going through another redirect makes the browser load the page twice.
  redirect(
    result.user.role === "superadmin" ? "/admin/projects" : "/dashboard",
  );
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function login(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return authenticate("/auth/login", form, {
    email: field(form, "email"),
  });
}

export async function signup(
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  return authenticate("/auth/signup", form, {
    projectName: field(form, "projectName"),
    name: field(form, "name"),
    email: field(form, "email"),
  });
}

export async function logout() {
  const token = await getSessionToken();
  if (token) {
    try {
      await api("/auth/logout", { method: "POST", token });
    } catch (error) {
      // A 401 means the session had already ended. Either way this browser is logged out below.
      if (!(error instanceof ApiError && error.status === 401))
        console.error("Logout request failed", error);
    }
  }
  await clearSession();
  redirect("/login");
}
