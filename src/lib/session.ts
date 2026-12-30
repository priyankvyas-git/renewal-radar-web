import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { api, ApiError, type Account, type AuthResult } from "./api";

const COOKIE = "renewal_radar_session";

export async function getSessionToken() {
  return (await cookies()).get(COOKIE)?.value;
}

export async function saveSession({ token, expiresAt }: AuthResult) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

/** The logged-in account as confirmed by the API, or null. Runs once per request. */
export const getAccount = cache(async (): Promise<Account | null> => {
  const token = await getSessionToken();
  if (!token) return null;
  try {
    return await api<Account>("/auth/me", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** Call at the top of every private page: sends visitors without a valid session to the login page. */
export async function requireAccount(): Promise<Account> {
  return (await getAccount()) ?? redirect("/login");
}

/** Call at the top of every project page. Only the superadmin has no project. */
export async function requireProjectAccount() {
  const account = await requireAccount();
  const { project } = account;
  if (!project) redirect("/admin/projects");
  return { ...account, project };
}

/** Call at the top of every superadmin page. The API checks the role again on each request. */
export async function requireSuperadmin(): Promise<Account> {
  const account = await requireAccount();
  if (account.role !== "superadmin") redirect("/dashboard");
  return account;
}
