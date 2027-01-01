"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import dynamic from "next/dynamic";
import { useActionState, useId, useState } from "react";
import { EMAIL_PATTERN } from "@/lib/email-pattern";
import { encryptPassword } from "@/lib/encrypt-password";
import { limitMessage } from "@/lib/limit-message";
import { namePattern, nameRuleMessage, type NameRule } from "@/lib/name-rules";
import { PASSWORD_PATTERN, passwordError } from "@/lib/password-rules";

/** Errors to show, plus the values to refill the form with (never a password). */
export type FormState = {
  errors: string[];
  values: Record<string, string>;
  saved?: boolean;
};

type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "date" | "textarea";
  /** For choosing a password, not for entering an existing one: requires a mix of characters. */
  strongPassword?: boolean;
  /** For a name: what it has to contain. */
  nameRule?: NameRule;
  /** For an email field: allows several addresses, separated by commas. */
  multiple?: boolean;
  /** Shows a dropdown of these values, plus "Other", which asks for a new one. */
  options?: string[];
  /** Fields are required unless this is set. */
  optional?: boolean;
  autoComplete: string;
  /** Shows a number keyboard on phones. */
  inputMode?: "decimal";
  defaultValue?: string;
  hint?: string;
  minLength?: number;
  maxLength?: number;
  /** Earliest and latest date, such as "2027-03-31". */
  min?: string;
  max?: string;
};

// Loaded separately, so that forms without a date, such as the login, don't download the calendar.
const DateInput = dynamic(() =>
  import("./date-input").then((module) => module.DateInput),
);

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Can't clash with a real option, because the API trims names. */
const OTHER = " other";

/** The message to show under a field, or "" when its value is valid. */
function validationMessage(
  input: Control,
  { label, nameRule }: Pick<Field, "label" | "nameRule">,
) {
  const { validity } = input;
  if (validity.customError) return input.validationMessage;
  // An incomplete or impossible date.
  if (validity.badInput || validity.rangeUnderflow || validity.rangeOverflow)
    return "Enter a valid date.";
  if (validity.valueMissing) return `${label} is required.`;
  if (
    (validity.typeMismatch || validity.patternMismatch) &&
    input.type === "email"
  )
    return "Enter a valid email address, such as name@example.com.";
  if (validity.tooShort && "minLength" in input)
    return `${label} must be at least ${input.minLength} characters.`;
  if (validity.patternMismatch && nameRule)
    return nameRuleMessage(label, nameRule);
  // Only emails and names, handled above, and new passwords have a pattern.
  if (validity.patternMismatch) return passwordError(input.value, label);
  return input.validationMessage;
}

/** A dropdown whose "Other" choice reveals a text box. Whichever is in use submits the field. */
function SelectOrOther({
  options,
  newLabel,
  ...props
}: TextFieldProps & { options: string[]; newLabel: string }) {
  const { id, name, error, helperText, defaultValue, slotProps, onChange } =
    props;
  const initial = String(defaultValue ?? "");
  const [choice, setChoice] = useState(
    initial === "" || options.includes(initial) ? initial : OTHER,
  );
  const other = choice === OTHER;

  return (
    <Stack spacing={2}>
      <TextField
        {...props}
        select
        name={other ? undefined : name}
        defaultValue={choice}
        error={!other && error}
        helperText={other ? undefined : helperText}
        slotProps={{ ...slotProps, select: { native: true } }}
        onChange={(event) => {
          setChoice(event.target.value);
          onChange?.(event);
        }}
      >
        <option value="" disabled>
          Choose one
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
        <option value={OTHER}>Other (add a new one)</option>
      </TextField>
      {other && (
        <TextField
          {...props}
          id={`${id}-other`}
          label={newLabel}
          defaultValue={options.includes(initial) ? "" : initial}
        />
      )}
    </Stack>
  );
}

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** Wraps an action so that the form's passwords are encrypted before they leave the browser. */
function withEncryptedPasswords(action: Action, names: string[]): Action {
  return async (state, form) => {
    const values = Object.fromEntries(
      [...form].filter(([name]) => !names.includes(name)),
    ) as Record<string, string>;
    const encryptedForm = new FormData();
    for (const [name, value] of Object.entries(values))
      encryptedForm.set(name, value);
    try {
      await Promise.all(
        names.map(async (name) =>
          encryptedForm.set(
            name,
            await encryptPassword(String(form.get(name) ?? "")),
          ),
        ),
      );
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
  submitVariant = "contained",
  pendingLabel,
  savedLabel = "Changes saved.",
}: {
  action: Action;
  fields: Field[];
  submitLabel: string;
  /** "outlined" is for an action that isn't the main one on its page. */
  submitVariant?: "contained" | "outlined";
  pendingLabel: string;
  savedLabel?: string;
}) {
  // By name too, because the superadmin can see the password they choose for someone else.
  const passwords = fields
    .filter(({ name, type }) => name === "password" || type === "password")
    .map(({ name }) => name);
  const [state, formAction, pending] = useActionState(
    passwords.length > 0 ? withEncryptedPasswords(action, passwords) : action,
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

  /** Shown under each field that is as long as it can be. */
  const [limits, setLimits] = useState<Record<string, string | undefined>>({});

  const validate = (
    input: Control,
    field: Pick<Field, "label" | "nameRule">,
  ) =>
    setFieldErrors((current) => ({
      ...current,
      [input.name]: validationMessage(input, field),
    }));

  return (
    <Stack
      component="form"
      action={formAction}
      spacing={2.5}
      onChange={() => setEdited(true)}
      onSubmit={() => {
        setEdited(false);
        setLimits({});
      }}
    >
      <div>
        {state.errors.length > 0 && (
          <Alert severity="error">
            {state.errors.map((error) => (
              <div key={error}>{error}</div>
            ))}
          </Alert>
        )}
        {/* Always on the page, so that screen readers announce what appears in it. */}
        <div role="status">
          {state.saved && !edited && !pending && (
            <Alert severity="success" role="presentation">
              {savedLabel}
            </Alert>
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
          autoComplete,
          strongPassword,
          nameRule,
          ...input
        }) => {
          const id = `${formId}-${name}`;
          const value = state.values[name] ?? defaultValue;
          const onInvalid = (event: React.InvalidEvent<Control>) => {
            // Replaces the browser's popup, which also means focusing the first invalid field ourselves.
            event.preventDefault();
            const control = event.currentTarget;
            validate(control, { label, nameRule });
            if (
              control.form?.querySelector(
                ":is(input, select, textarea):invalid",
              ) === control
            )
              control.focus();
          };
          const props: TextFieldProps = {
            id,
            name,
            label: optional ? `${label} (optional)` : label,
            required: !optional,
            fullWidth: true,
            autoComplete,
            defaultValue: value,
            error: Boolean(fieldErrors[name]),
            helperText: fieldErrors[name] || limits[name] || hint,
            onChange: (event) => {
              const { maxLength } = input;
              if (maxLength) {
                const message = limitMessage(event.target.value, maxLength);
                setLimits((current) => ({ ...current, [name]: message }));
              }
              if (fieldErrors[name]) validate(event.target, { label, nameRule });
            },
            slotProps: {
              // React resets the form after each submit without MUI noticing, so a label that moves could cover a value.
              inputLabel: { shrink: true },
              htmlInput: {
                ...input,
                pattern:
                  type === "email"
                    ? EMAIL_PATTERN
                    : strongPassword
                      ? PASSWORD_PATTERN
                      : nameRule && namePattern(nameRule),
                onInvalid,
              },
            },
          };
          if (options) {
            return (
              <SelectOrOther
                key={`${name}-${submissions}`}
                options={options}
                newLabel={`New ${label.toLowerCase()}`}
                {...props}
              />
            );
          }
          if (type === "date") {
            return (
              <DateInput
                key={`${name}-${submissions}`}
                id={id}
                name={name}
                label={optional ? `${label} (optional)` : label}
                required={!optional}
                defaultValue={value}
                min={input.min}
                max={input.max}
                error={Boolean(fieldErrors[name])}
                helperText={fieldErrors[name] || hint}
                onChange={(control) => {
                  setEdited(true);
                  if (fieldErrors[name]) validate(control, { label, nameRule });
                }}
                onInvalid={onInvalid}
              />
            );
          }
          if (type === "textarea")
            return <TextField key={name} multiline minRows={3} {...props} />;
          return <TextField key={name} type={type} {...props} />;
        },
      )}
      <Button
        type="submit"
        variant={submitVariant}
        size="large"
        loading={pending}
        loadingPosition="start"
      >
        {pending ? pendingLabel : submitLabel}
      </Button>
    </Stack>
  );
}
