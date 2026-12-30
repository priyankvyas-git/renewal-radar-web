"use server";

import type { FormState } from "@/components/form";
import { saveReminders } from "@/lib/save-reminders";

export async function updateProjectReminders(id: string, _state: FormState, form: FormData): Promise<FormState> {
  return saveReminders(`/projects/${encodeURIComponent(id)}/reminder-settings`, "/admin", form);
}
