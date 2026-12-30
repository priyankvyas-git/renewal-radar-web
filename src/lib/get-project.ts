import "server-only";
import { notFound } from "next/navigation";
import { api, ApiError, type Project } from "./api";
import { getSessionToken } from "./session";

/** One project for a superadmin page, which shows "not found" if there is none with this ID. */
export async function getProject(id: string) {
  try {
    return await api<Project>(`/projects/${encodeURIComponent(id)}`, {
      token: await getSessionToken(),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
