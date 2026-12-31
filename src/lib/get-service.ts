import "server-only";
import { notFound } from "next/navigation";
import { api, ApiError, type ServiceRecordDetail } from "./api";
import { getSessionToken } from "./session";

/** One service, or the "not found" page if there is none. `path` lists the services it is looked up in. */
export async function getService(path: string, id: string) {
  try {
    return await api<ServiceRecordDetail>(`${path}/${encodeURIComponent(id)}`, { token: await getSessionToken() });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}
