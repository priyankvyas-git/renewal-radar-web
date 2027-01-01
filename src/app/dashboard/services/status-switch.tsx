"use client";

import { useActionState } from "react";
import type { FormState } from "@/components/form";
import styles from "./status-switch.module.css";

/** Turns a service on or off. While it is off, no reminders are sent for it. */
export function StatusSwitch({
  name,
  isActive,
  label,
  toggle,
}: {
  name: string;
  isActive: boolean;
  /** The status shown beside the switch, such as "Draft". */
  label: string;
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
        {label}
      </button>
      <div role="alert" className={styles.error}>
        {state.errors.join(" ")}
      </div>
    </form>
  );
}
