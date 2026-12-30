"use server";

import type { FormState } from "@/components/form";
import type { ReminderSettings } from "@/lib/api";
import { sendChange } from "@/lib/send-change";
import { splitList } from "@/lib/split-list";

export async function updateReminders(_state: FormState, form: FormData): Promise<FormState> {
  const values = {
    daysBefore: String(form.get("daysBefore") ?? ""),
    remindAfterExpiry: String(form.get("remindAfterExpiry") ?? ""),
  };
  const result = await sendChange<ReminderSettings>(
    "PATCH",
    "/reminder-settings",
    // Text that isn't a number is sent as null, which the API refuses with a message.
    { daysBefore: splitList(values.daysBefore).map(Number), remindAfterExpiry: values.remindAfterExpiry === "on" },
    "/dashboard",
    values,
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}
