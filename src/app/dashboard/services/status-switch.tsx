"use client";

import { useActionState } from "react";
import { setServiceActive } from "./actions";
import styles from "./status-switch.module.css";

/** Turns a service on or off. While it is off, no reminders are sent for it. */
export function StatusSwitch({ id, name, isActive }: { id: string; name: string; isActive: boolean }) {
  const [state, formAction, pending] = useActionState(setServiceActive.bind(null, id, !isActive), {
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
