"use server";

import type { FormState } from "@/components/form";
import { saveReminders } from "@/lib/save-reminders";

export async function updateReminders(_state: FormState, form: FormData): Promise<FormState> {
  return saveReminders("/reminder-settings", "/dashboard", form);
}
