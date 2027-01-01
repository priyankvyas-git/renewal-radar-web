import { changePassword } from "@/lib/change-password";
import { PASSWORD_HINT } from "@/lib/password-rules";
import { Form } from "./form";

/** Changes the password of whoever is logged in, whether a project user or the superadmin. */
export function ChangePasswordForm() {
  return (
    <Form
      action={changePassword}
      submitLabel="Change password"
      pendingLabel="Changing password…"
      savedLabel="Password changed. Any other devices have been logged out."
      fields={[
        {
          name: "currentPassword",
          label: "Current password",
          type: "password",
          autoComplete: "current-password",
          // Passwords set before the limit became 64 can be longer.
          maxLength: 128,
        },
        {
          name: "newPassword",
          label: "New password",
          type: "password",
          autoComplete: "new-password",
          hint: PASSWORD_HINT,
          strongPassword: true,
          minLength: 8,
          maxLength: 64,
        },
        {
          name: "confirmPassword",
          label: "Confirm new password",
          type: "password",
          autoComplete: "new-password",
          minLength: 8,
          maxLength: 64,
        },
      ]}
    />
  );
}
