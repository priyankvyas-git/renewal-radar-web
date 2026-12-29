import type { Metadata } from "next";
import Link from "next/link";
import { login } from "../actions";
import { AuthForm } from "../auth-form";

export const metadata: Metadata = { title: "Log in | Renewal Radar" };

export default function LoginPage() {
  return (
    <>
      <h1>Log in</h1>
      <AuthForm
        action={login}
        submitLabel="Log in"
        pendingLabel="Logging in…"
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "email" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password", maxLength: 128 },
        ]}
      />
      <p>New here? <Link href="/signup">Create a project account</Link></p>
    </>
  );
}
