import "server-only";
import type { FormState } from "@/components/form";
import { sendChange } from "./send-change";

/** Saves the reminder settings form to `path`, then refreshes every page under `refresh`. */
export async function saveReminders(path: string, refresh: string, form: FormData): Promise<FormState> {
  const values = {
    remindAfterExpiry: String(form.get("remindAfterExpiry") ?? ""),
    reminderTime: String(form.get("reminderTime") ?? ""),
  };
  const result = await sendChange<object>(
    "PATCH",
    path,
    {
      remindAfterExpiry: values.remindAfterExpiry === "on",
      reminderTime: values.reminderTime,
    },
    refresh,
    values,
  );
  return "errors" in result ? (result as FormState) : { errors: [], values: {}, saved: true };
}
