import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { api, ApiError, UNREACHABLE } from "./api";
import { getSessionToken } from "./session";

/**
 * Sends a form's change to the API, which checks that this user may make it, then refreshes every page under
 * `refresh`. Returns the API's result, or what to show in the form. `values` refills the form after an error, and is
 * only needed when the body isn't made of the form's own text.
 */
export async function sendChange<T extends object>(
  method: "POST" | "PATCH",
  path: string,
  body: object,
  refresh: string,
  formValues = body as Record<string, string>,
): Promise<T | FormState> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  try {
    const result = await api<T>(path, { method, body, token });
    revalidatePath(refresh, "layout");
    return result;
  } catch (error) {
    const { password: _password, ...values } = formValues;
    if (error instanceof ApiError) {
      if (error.status === 401) redirect("/login");
      return { errors: error.messages, values };
    }
    console.error("Could not reach the API", error);
    return { errors: [UNREACHABLE], values };
  }
}
