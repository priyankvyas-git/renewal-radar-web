import type { Metadata } from "next";
import Link from "next/link";
import { Form } from "@/components/form";
import { login } from "../actions";

export const metadata: Metadata = { title: "Log in | Renewal Radar" };

export default function LoginPage() {
  return (
    <>
      <h1>Log in</h1>
      <Form
        action={login}
        submitLabel="Log in"
        pendingLabel="Logging in…"
        fields={[
          // Longer than sign-up allows, so that accounts made before its limits were lowered can still log in.
          { name: "email", label: "Email", type: "email", autoComplete: "email", maxLength: 254 },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password", maxLength: 128 },
        ]}
      />
      <p>New here? <Link href="/signup">Create a project account</Link></p>
    </>
  );
}
