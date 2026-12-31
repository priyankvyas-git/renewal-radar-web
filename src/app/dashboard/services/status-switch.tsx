"use client";

import { useActionState } from "react";
import type { FormState } from "@/components/form";
import styles from "./status-switch.module.css";

/** Turns a service on or off. While it is off, no reminders are sent for it. */
export function StatusSwitch({
  name,
  isActive,
  toggle,
}: {
  name: string;
  isActive: boolean;
  /** Saves the opposite of `isActive`. */
  toggle: () => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(toggle, {
    errors: [],
    values: {},
  });

  return (
    <form action={formAction}>
      <button
        type="submit"
        role="switch"
        aria-checked={isActive}
        aria-label={`Reminders for ${name}`}
        className={styles.switch}
        disabled={pending}
      >
        <span className={styles.track} aria-hidden="true" />
        {isActive ? "Active" : "Inactive"}
      </button>
      <div role="alert" className={styles.error}>
        {state.errors.join(" ")}
      </div>
    </form>
  );
}
