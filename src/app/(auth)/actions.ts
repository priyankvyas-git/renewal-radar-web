"use server";

import { redirect } from "next/navigation";
import { api, ApiError, type AuthResult } from "@/lib/api";
import { clearSession, getSessionToken, saveSession } from "@/lib/session";

/** Errors to show, plus what was typed (never the password) so the form can be refilled. */
export type AuthFormState = { errors: string[]; values: Record<string, string> };

async function authenticate(path: string, body: Record<string, string>): Promise<AuthFormState> {
  try {
    await saveSession(await api<AuthResult>(path, { method: "POST", body }));
  } catch (error) {
    const { password: _password, ...values } = body;
    if (error instanceof ApiError) return { errors: error.messages, values };
    console.error("Could not reach the API", error);
    return { errors: ["We can't reach the server right now. Please try again shortly."], values };
  }
  redirect("/dashboard");
}

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function login(_state: AuthFormState, form: FormData): Promise<AuthFormState> {
  return authenticate("/auth/login", {
    email: field(form, "email"),
    password: field(form, "password"),
  });
}

export async function signup(_state: AuthFormState, form: FormData): Promise<AuthFormState> {
  return authenticate("/auth/signup", {
    projectName: field(form, "projectName"),
    name: field(form, "name"),
    email: field(form, "email"),
    password: field(form, "password"),
  });
}

export async function logout() {
  const token = await getSessionToken();
  if (token) {
    try {
      await api("/auth/logout", { method: "POST", token });
    } catch (error) {
      // A 401 means the session had already ended. Either way this browser is logged out below.
      if (!(error instanceof ApiError && error.status === 401)) console.error("Logout request failed", error);
    }
  }
  await clearSession();
  redirect("/login");
}
