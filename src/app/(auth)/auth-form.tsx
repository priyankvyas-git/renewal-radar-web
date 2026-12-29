"use client";

import { useActionState, useState } from "react";
import type { AuthFormState } from "./actions";
import styles from "./auth.module.css";

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
};

/** The message to show under a field, or "" when its value is valid. */
function validationMessage(input: HTMLInputElement, label: string) {
  const { validity } = input;
  if (validity.valueMissing) return `${label} is required.`;
  if (validity.typeMismatch && input.type === "email") return "Enter a valid email address.";
  if (validity.tooShort) return `${label} must be at least ${input.minLength} characters.`;
  return input.validationMessage;
}

export function AuthForm({
  action,
  fields,
  submitLabel,
  pendingLabel,
}: {
  action: (state: AuthFormState, form: FormData) => Promise<AuthFormState>;
  fields: Field[];
  submitLabel: string;
  pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { errors: [], values: {} });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (input: HTMLInputElement, label: string) =>
    setFieldErrors((current) => ({ ...current, [input.name]: validationMessage(input, label) }));

  return (
    <form action={formAction} className={styles.form}>
      <div role="alert">
        {state.errors.length > 0 && (
          <ul className={styles.errors}>
            {state.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
      </div>
      {fields.map(({ name, label, type = "text", hint, ...input }) => (
        <div key={name} className={styles.field}>
          <label htmlFor={name}>{label}</label>
          <input
            id={name}
            name={name}
            type={type}
            required
            defaultValue={state.values[name]}
            aria-invalid={Boolean(fieldErrors[name])}
            aria-describedby={
              [fieldErrors[name] && `${name}-error`, hint && `${name}-hint`].filter(Boolean).join(" ") || undefined
            }
            onInvalid={(event) => {
              // Replaces the browser's popup, which also means focusing the first invalid field ourselves.
              event.preventDefault();
              const input = event.currentTarget;
              validate(input, label);
              if (input.form?.querySelector("input:invalid") === input) input.focus();
            }}
            onChange={(event) => {
              if (fieldErrors[name]) validate(event.currentTarget, label);
            }}
            {...input}
          />
          {fieldErrors[name] && (
            <span id={`${name}-error`} className={styles.fieldError}>{fieldErrors[name]}</span>
          )}
          {hint && <small id={`${name}-hint`}>{hint}</small>}
        </div>
      ))}
      <button type="submit" className="button" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
