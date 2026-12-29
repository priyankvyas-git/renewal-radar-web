"use client";

import { useActionState, useId, useState } from "react";
import styles from "./form.module.css";

/** Errors to show, plus the values to refill the form with (never a password). */
export type FormState = { errors: string[]; values: Record<string, string>; saved?: boolean };

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  autoComplete: string;
  defaultValue?: string;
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

export function Form({
  action,
  fields,
  submitLabel,
  pendingLabel,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  fields: Field[];
  submitLabel: string;
  pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, { errors: [], values: {} });
  const [edited, setEdited] = useState(false);
  // Keeps field IDs unique when a page has several forms.
  const formId = useId();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (input: HTMLInputElement, label: string) =>
    setFieldErrors((current) => ({ ...current, [input.name]: validationMessage(input, label) }));

  return (
    <form
      action={formAction}
      className={styles.form}
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
    >
      <div>
        <div role="alert">
          {state.errors.length > 0 && (
            <ul className={styles.errors}>
              {state.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
        </div>
        <div role="status">
          {state.saved && !edited && !pending && <p className={styles.saved}>Changes saved.</p>}
        </div>
      </div>
      {fields.map(({ name, label, type = "text", hint, defaultValue, ...input }) => {
        const id = `${formId}-${name}`;
        return (
          <div key={name} className={styles.field}>
            <label htmlFor={id}>{label}</label>
            <input
              id={id}
              name={name}
              type={type}
              required
              defaultValue={state.values[name] ?? defaultValue}
              aria-invalid={Boolean(fieldErrors[name])}
              aria-describedby={
                [fieldErrors[name] && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined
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
              <span id={`${id}-error`} className={styles.fieldError}>{fieldErrors[name]}</span>
            )}
            {hint && <small id={`${id}-hint`}>{hint}</small>}
          </div>
        );
      })}
      <button type="submit" className="button" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
