import type { Metadata } from "next";
import Link from "next/link";
import { Form } from "@/components/form";
import { PASSWORD_HINT } from "@/lib/password-rules";
import { signup } from "../actions";

export const metadata: Metadata = { title: "Sign up | Renewal Radar" };

export default function SignupPage() {
  return (
    <>
      <h1>Create a project account</h1>
      <Form
        action={signup}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        fields={[
          { name: "projectName", label: "Project name", autoComplete: "organization", nameRule: "letterOrNumber", minLength: 2, maxLength: 80 },
          { name: "name", label: "Your name", autoComplete: "name", nameRule: "letter", minLength: 2, maxLength: 80 },
          { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 100 },
          {
            name: "password",
            label: "Password",
            type: "password",
            autoComplete: "new-password",
            hint: PASSWORD_HINT,
            strongPassword: true,
            minLength: 8,
            maxLength: 64,
          },
        ]}
      />
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </>
  );
}
