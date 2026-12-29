import type { Metadata } from "next";
import Link from "next/link";
import { signup } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Sign up | Renewal Radar" };

export default function SignupPage() {
  return (
    <>
      <h1>Create a project account</h1>
      <AuthForm
        action={signup}
        submitLabel="Create account"
        pendingLabel="Creating account…"
        fields={[
          { name: "projectName", label: "Project name", autoComplete: "organization", minLength: 2, maxLength: 120 },
          { name: "name", label: "Your name", autoComplete: "name", minLength: 2, maxLength: 120 },
          { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
          {
            name: "password",
            label: "Password",
            type: "password",
            autoComplete: "new-password",
            hint: "At least 8 characters",
            minLength: 8,
            maxLength: 128,
          },
        ]}
      />
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </>
  );
}
