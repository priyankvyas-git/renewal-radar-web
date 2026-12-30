"use client";

import { useActionState, useId, useState } from "react";
import { encryptPassword } from "@/lib/encrypt-password";
import styles from "./form.module.css";

/** Errors to show, plus the values to refill the form with (never a password). */
export type FormState = {
  errors: string[];
  values: Record<string, string>;
  saved?: boolean;
};

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "date" | "textarea" | "checkbox";
  /** For an email field: allows several addresses, separated by commas. */
  multiple?: boolean;
  /** Shows a dropdown of these values, plus "Other", which asks for a new one. */
  options?: string[];
  /** Fields are required unless this is set. */
  optional?: boolean;
  autoComplete: string;
  defaultValue?: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
  /** Earliest and latest date, such as "2027-03-31". */
  min?: string;
  max?: string;
};

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Can't clash with a real option, because the API trims names. */
const OTHER = " other";

/** The message to show under a field, or "" when its value is valid. */
function validationMessage(input: Control, label: string) {
  const { validity } = input;
  // An incomplete or impossible date.
  if (validity.badInput || validity.rangeUnderflow || validity.rangeOverflow)
    return "Enter a valid date.";
  if (validity.valueMissing) return `${label} is required.`;
  if (validity.typeMismatch && input.type === "email")
    return "Enter a valid email address.";
  if (validity.tooShort && "minLength" in input)
    return `${label} must be at least ${input.minLength} characters.`;
  return input.validationMessage;
}

type ControlProps = Omit<
  React.ComponentProps<"input">,
  "ref" | "onInvalid" | "onChange"
> & {
  onInvalid: React.FormEventHandler<Control>;
  onChange: React.ChangeEventHandler<Control>;
};

/** A dropdown whose "Other" choice reveals a text box. Whichever is in use submits the field. */
function SelectOrOther({
  options,
  label,
  ...props
}: ControlProps & { options: string[]; label: string }) {
  const {
    id,
    name,
    required,
    defaultValue,
    minLength: _min,
    maxLength: _max,
    autoComplete: _auto,
    ...events
  } = props;
  const initial = String(defaultValue ?? "");
  const [choice, setChoice] = useState(
    initial === "" || options.includes(initial) ? initial : OTHER,
  );
  const other = choice === OTHER;

  return (
    <>
      <select
        {...(events as React.ComponentProps<"select">)}
        id={id}
        name={other ? undefined : name}
        required={required}
        defaultValue={choice}
        aria-invalid={!other && props["aria-invalid"]}
        onChange={(event) => {
          setChoice(event.currentTarget.value);
          props.onChange(event);
        }}
      >
        <option value="" disabled>
          Choose one
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
        <option value={OTHER}>Other (add a new one)</option>
      </select>
      {other && (
        <input
          {...props}
          id={`${id}-other`}
          type="text"
          aria-label={`New ${label.toLowerCase()}`}
          placeholder={`New ${label.toLowerCase()}`}
          defaultValue={options.includes(initial) ? "" : initial}
        />
      )}
    </>
  );
}

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Wraps an action so that the form's password is encrypted before it leaves the browser. */
function withEncryptedPassword(action: Action): Action {
  return async (state, form) => {
    const { password, ...values } = Object.fromEntries(form) as Record<
      string,
      string
    >;
    const encryptedForm = new FormData();
    for (const [name, value] of Object.entries(values))
      encryptedForm.set(name, value);
    try {
      encryptedForm.set("password", await encryptPassword(password));
    } catch (error) {
      // Never falls back to sending the password as it is.
      console.error("Could not encrypt the password", error);
      return {
        errors: ["We couldn't send your password securely. Please try again."],
        values,
      };
    }
    return action(state, encryptedForm);
  };
}

export function Form({
  action,
  fields,
  submitLabel,
  pendingLabel,
  savedLabel = "Changes saved.",
}: {
  action: Action;
  fields: Field[];
  submitLabel: string;
  pendingLabel: string;
  savedLabel?: string;
}) {
  const hasPassword = fields.some(({ name }) => name === "password");
  const [state, formAction, pending] = useActionState(
    hasPassword ? withEncryptedPassword(action) : action,
    { errors: [], values: {} },
  );
  const [edited, setEdited] = useState(false);
  const [lastState, setLastState] = useState(state);
  const [submissions, setSubmissions] = useState(0);
  if (state !== lastState) {
    setLastState(state);
    setSubmissions(submissions + 1);
  }
  // Keeps field IDs unique when a page has several forms.
  const formId = useId();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = (input: Control, label: string) =>
    setFieldErrors((current) => ({
      ...current,
      [input.name]: validationMessage(input, label),
    }));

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
          {state.saved && !edited && !pending && (
            <p className={styles.saved}>{savedLabel}</p>
          )}
        </div>
      </div>
      {fields.map(
        ({
          name,
          label,
          type = "text",
          hint,
          defaultValue,
          options,
          optional,
          ...input
        }) => {
          const id = `${formId}-${name}`;
          const value = state.values[name] ?? defaultValue;
          const props: ControlProps = {
            id,
            name,
            required: !optional,
            defaultValue: value,
            "aria-invalid": Boolean(fieldErrors[name]),
            "aria-describedby":
              [fieldErrors[name] && `${id}-error`, hint && `${id}-hint`]
                .filter(Boolean)
                .join(" ") || undefined,
            onInvalid: (event) => {
              // Replaces the browser's popup, which also means focusing the first invalid field ourselves.
              event.preventDefault();
              const control = event.currentTarget;
              validate(control, label);
              if (
                control.form?.querySelector(
                  ":is(input, select, textarea):invalid",
                ) === control
              )
                control.focus();
            },
            onChange: (event) => {
              if (fieldErrors[name]) validate(event.currentTarget, label);
            },
            ...input,
          };
          if (type === "checkbox") {
            return (
              <label key={name} className={styles.checkbox}>
                <input
                  type="checkbox"
                  id={id}
                  name={name}
                  defaultChecked={value === "on"}
                />
                {label}
              </label>
            );
          }
          return (
            <div key={name} className={styles.field}>
              <label htmlFor={id}>
                {label}
                {optional && " (optional)"}
              </label>
              {options ? (
                // The key starts it afresh after each submit, because React resets the form then.
                <SelectOrOther
                  key={submissions}
                  options={options}
                  label={label}
                  {...props}
                />
              ) : type === "textarea" ? (
                <textarea
                  rows={3}
                  {...(props as React.ComponentProps<"textarea">)}
                />
              ) : (
                <input type={type} {...props} />
              )}
              {fieldErrors[name] && (
                <span id={`${id}-error`} className={styles.fieldError}>
                  {fieldErrors[name]}
                </span>
              )}
              {hint && <small id={`${id}-hint`}>{hint}</small>}
            </div>
          );
        },
      )}
      <button type="submit" className="button" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
