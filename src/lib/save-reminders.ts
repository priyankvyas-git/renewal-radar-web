import "server-only";
import type { FormState } from "@/components/form";
import { sendChange } from "./send-change";

/** Saves the reminder settings form to `path`, then refreshes every page under `refresh`. */
export async function saveReminders(path: string, refresh: string, form: FormData): Promise<FormState> {
  // One entry for each selected day. The box for typing another day is usually empty.
  const daysBefore = form.getAll("daysBefore").filter(Boolean);
  const values = {
    daysBefore: daysBefore.join(","),
    remindAfterExpiry: String(form.get("remindAfterExpiry") ?? ""),
    reminderTime: String(form.get("reminderTime") ?? ""),
  };
  const result = await sendChange<object>(
    "PATCH",
    path,
    // Text that isn't a number is sent as null, which the API refuses with a message.
    {
      daysBefore: daysBefore.map(Number),
      remindAfterExpiry: values.remindAfterExpiry === "on",
      reminderTime: values.reminderTime,
    },
    refresh,
    values,
  );
  return "errors" in result ? (result as FormState) : { errors: [], values: {}, saved: true };
}
