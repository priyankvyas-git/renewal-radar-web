"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/en-gb";
import { startTransition, useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { FormState } from "@/components/form";
import type { ServiceRecord } from "@/lib/api";
import { DateChoices } from "./date-choices";
import { addDraft, EmailChips, type EmailList } from "./email-chips";
import { TypePicker } from "./type-picker";

const MIN_DATE = dayjs("2000-01-01");
const MAX_DATE = dayjs("2099-12-31");

type Period = [amount: number, unit: "week" | "month" | "year"];
const EXPIRY_PERIODS: Period[] = [[1, "month"], [3, "month"], [6, "month"], [1, "year"], [2, "year"]];
const REMINDER_PERIODS: Period[] = [[1, "week"], [2, "week"], [1, "month"], [2, "month"]];

const describe = ([amount, unit]: Period) => `${amount} ${unit}${amount === 1 ? "" : "s"}`;

/** A renewal runs from the current expiry date, a new service from today. */
const expiryChoices = (current?: string) =>
  EXPIRY_PERIODS.map((period) => ({
    label: `${current ? "+" : "In "}${describe(period)}`,
    date: dayjs(current).add(...period),
  }));

const reminderChoices = (expiryDate: Dayjs) =>
  REMINDER_PERIODS.map((period) => {
    const date = expiryDate.subtract(...period);
    return { label: `${describe(period)} before`, date, disabled: date.isBefore(dayjs(), "day") };
  });

type Values = {
  name: string;
  itemType: string;
  expiryDate: Dayjs | null;
  recipients: EmailList;
  oneTimeReminderDate: Dayjs | null;
  notes: string;
};
type Errors = Partial<Record<keyof Values, string>>;

function textError(value: string, label: string, min: number) {
  const { length } = value.trim();
  if (length === 0) return `${label} is required.`;
  if (length < min) return `${label} must be at least ${min} characters.`;
}

function dateError(date: Dayjs | null) {
  // A partly typed date is invalid rather than null.
  if (date && (!date.isValid() || date.isBefore(MIN_DATE, "day") || date.isAfter(MAX_DATE, "day")))
    return "Enter a valid date.";
}

function reminderDateError({ oneTimeReminderDate: date, expiryDate }: Values) {
  if (date?.isValid() && expiryDate?.isValid() && !date.isBefore(expiryDate, "day"))
    return "Choose a date before the expiry date.";
  return dateError(date);
}

/** The API checks everything again. */
function validate(values: Values): Errors {
  return {
    name: textError(values.name, "Service name", 2),
    itemType: values.itemType ? undefined : "Choose a type, or add a new one.",
    expiryDate: values.expiryDate ? dateError(values.expiryDate) : "Expiry date is required.",
    recipients: 
      values.recipients.error ??
      (values.recipients.emails.length === 0 ? "Add at least one reminder email." : undefined),
    oneTimeReminderDate: reminderDateError(values),
  };
}

const toDate = (iso?: string | null) => (iso ? dayjs(iso) : null);

function toFormData({ recipients, ...values }: Values) {
  const form = new FormData();
  form.set("recipients", recipients.emails.join(","));
  for (const [name, value] of Object.entries(values))
    form.set(name, dayjs.isDayjs(value) ? value.format("YYYY-MM-DD") : (value ?? ""));
  return form;
}

export function ServiceFields({
  action,
  itemTypes,
  service,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  itemTypes: string[];
  service?: ServiceRecord;
}) {
  const [state, submit, pending] = useActionState(action, { errors: [], values: {} });
  const [values, setValues] = useState<Values>({
    name: service?.name ?? "",
    itemType: service?.itemType ?? "",
    expiryDate: toDate(service?.expiryDate),
    recipients: { emails: service?.recipients ?? [], draft: "" },
    oneTimeReminderDate: toDate(service?.oneTimeReminderDate),
    notes: service?.notes ?? "",
  });
  // Errors first appear on submit, then update as the user corrects them.
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validate(values) : {};
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Values>(name: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [name]: value }));

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    // Includes an email that was typed but not added yet, so that saving never loses it.
    const complete = { ...values, recipients: addDraft(values.recipients) };
    if (Object.values(validate(complete)).some(Boolean)) {
      flushSync(() => {
        setValues(complete);
        setSubmitted(true);
      });
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      // A date field can't be focused itself, only its day, month and year parts.
      (invalid?.querySelector<HTMLElement>('[role="spinbutton"]') ?? invalid)?.focus();
      return;
    }
    setValues(complete);
    startTransition(() => submit(toFormData(complete)));
  };

  const help = (name: keyof Values, hint?: string) => ({
    error: Boolean(errors[name]),
    helperText: errors[name] ?? hint,
  });

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <Stack component="form" ref={formRef} onSubmit={onSubmit} noValidate spacing={2.5}>
        {state.errors.length > 0 && (
          <Alert severity="error">
            {state.errors.map((error) => (
              <div key={error}>{error}</div>
            ))}
          </Alert>
        )}
        <TextField
          label="Service name"
          name="name"
          required
          autoComplete="off"
          value={values.name}
          onChange={(event) => set("name", event.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
          {...help("name", "For example, example.com or Production server")}
        />
        <TypePicker
          value={values.itemType}
          onChange={(value) => set("itemType", value)}
          itemTypes={itemTypes}
          error={Boolean(errors.itemType)}
          helperText={errors.itemType ?? "Search the list, or type a new one to add it."}
        />
        <div>
          <DatePicker
            sx={{ width: "100%" }}
            label="Expiry date"
            value={values.expiryDate}
            onChange={(date) => set("expiryDate", date)}
            minDate={MIN_DATE}
            maxDate={MAX_DATE}
            views={["year", "month", "day"]}
            openTo="day"
            slotProps={{
              textField: {
                required: true,
                ...help(
                  "expiryDate",
                  service && "When you renew, pick how long for or enter the new date. The previous one is kept below.",
                ),
              },
            }}
          />
          <DateChoices
            label={service ? "Renew from the current expiry date" : "Quick expiry dates"}
            choices={expiryChoices(service?.expiryDate)}
            value={values.expiryDate}
            onChoose={(date) => set("expiryDate", date)}
          />
        </div>
        <EmailChips
          value={values.recipients}
          onChange={(value) => set("recipients", value)}
          error={values.recipients.error ?? errors.recipients}
          hint="Who handles this service. Press Enter after each email."
        />
        <div>
          <DatePicker
            sx={{ width: "100%" }}
            label="Other reminder date (optional)"
            value={values.oneTimeReminderDate}
            onChange={(date) => set("oneTimeReminderDate", date)}
            minDate={dayjs()}
            maxDate={values.expiryDate?.isValid() ? values.expiryDate.subtract(1, "day") : MAX_DATE}
            views={["year", "month", "day"]}
            openTo="day"
            slotProps={{
              field: { clearable: true },
              textField: help(
                "oneTimeReminderDate",
                "One extra reminder, sent only once on this date at the project’s reminder time. Must be before the expiry date.",
              ),
            }}
          />
          {values.expiryDate?.isValid() && (
            <DateChoices
              label="Quick reminder dates"
              choices={reminderChoices(values.expiryDate)}
              value={values.oneTimeReminderDate}
              onChoose={(date) => set("oneTimeReminderDate", date)}
            />
          )}
        </div>
        <TextField
          label="Notes (optional)"
          name="notes"
          multiline
          minRows={3}
          autoComplete="off"
          value={values.notes}
          onChange={(event) => set("notes", event.target.value)}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          {...help("notes", "Don’t store passwords or other login details here.")}
        />
        <Button type="submit" variant="contained" size="large" loading={pending} loadingPosition="start">
          {pending ? "Saving…" : service ? "Save service" : "Add service"}
        </Button>
      </Stack>
    </LocalizationProvider>
  );
}
