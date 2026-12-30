"use server";

import type { FormState } from "@/components/form";
import type { Account } from "@/lib/api";
import { decryptPassword, UNREADABLE_PASSWORD } from "@/lib/password-key";
import { sendChange } from "@/lib/send-change";

export async function changePassword(_state: FormState, form: FormData): Promise<FormState> {
  const [currentPassword, newPassword, confirmPassword] = await Promise.all(
    ["currentPassword", "newPassword", "confirmPassword"].map((name) => decryptPassword(form, name)),
  );
  const failed = (error: string): FormState => ({ errors: [error], values: {} });
  if (currentPassword === null || newPassword === null || confirmPassword === null) return failed(UNREADABLE_PASSWORD);
  if (newPassword !== confirmPassword) return failed("The new passwords don’t match.");

  const result = await sendChange<Account>(
    "POST",
    "/auth/change-password",
    { currentPassword, newPassword },
    "/",
    // Never sends the passwords back to the browser.
    {},
  );
  return "errors" in result ? result : { errors: [], values: {}, saved: true };
}
