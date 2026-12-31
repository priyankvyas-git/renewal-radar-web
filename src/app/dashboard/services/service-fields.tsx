"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/en-gb";
import { startTransition, useActionState, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { DayPicker } from "@/components/day-picker";
import type { FormState } from "@/components/form";
import { ReminderSettingsForm } from "@/components/reminder-settings-form";
import type { ReminderSettings, ServiceRecord } from "@/lib/api";
import { parseRupees } from "@/lib/rupees";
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

/** Two columns where the form has the room, which depends on its panel and not on the screen. */
const COLUMNS = {
  display: "grid",
  gap: 2.5,
  alignItems: "start",
  gridTemplateColumns: "minmax(0, 1fr)",
  "@container (min-width: 620px)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))", columnGap: 4 },
};

type Values = {
  name: string;
  itemType: string;
  expiryDate: Dayjs | null;
  recipients: EmailList;
  oneTimeReminderDate: Dayjs | null;
  notes: string;
  provider: string;
  issueDate: Dayjs | null;
  /** Empty if nobody is chosen. */
  responsibleEmail: string;
  renewalCost: string;
  renewalUrl: string;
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

function issueDateError({ issueDate: date, expiryDate }: Values) {
  if (date?.isValid() && expiryDate?.isValid() && date.isAfter(expiryDate, "day"))
    return "The issue date can’t be after the expiry date.";
  return dateError(date);
}

function urlError(text: string) {
  const url = text.trim();
  if (url && !(/^https?:\/\//i.test(url) && URL.canParse(url))) return "Enter a full link, starting with https://.";
}

/** Someone who no longer receives the reminders can't stay responsible. */
const responsibleFor = ({ responsibleEmail, recipients }: Values) =>
  recipients.emails.includes(responsibleEmail) ? responsibleEmail : "";

/** The API checks everything again. */
function validate(values: Values): Errors {
  return {
    name: textError(values.name, "Service name", 2),
    itemType: values.itemType.trim() ? textError(values.itemType, "Type", 2) : "Choose a type, or add a new one.",
    expiryDate: values.expiryDate ? dateError(values.expiryDate) : "Expiry date is required.",
    recipients: 
      values.recipients.error ??
      (values.recipients.emails.length === 0 ? "Add at least one reminder email." : undefined),
    oneTimeReminderDate: reminderDateError(values),
    issueDate: issueDateError(values),
    renewalCost:
      parseRupees(values.renewalCost) === undefined ? "Enter an amount such as 2000 or 1999.50." : undefined,
    renewalUrl: urlError(values.renewalUrl),
  };
}

const toDate = (iso?: string | null) => (iso ? dayjs(iso) : null);

function toFormData(all: Values, daysBefore: FormDataEntryValue[]) {
  const { recipients, ...values } = { ...all, responsibleEmail: responsibleFor(all) };
  const form = new FormData();
  form.set("recipients", recipients.emails.join(","));
  for (const day of daysBefore) form.append("daysBefore", day);
  for (const [name, value] of Object.entries(values))
    form.set(name, dayjs.isDayjs(value) ? value.format("YYYY-MM-DD") : String(value ?? ""));
  return form;
}

export function ServiceFields({
  action,
  itemTypes,
  service,
  showDays,
  reminderStep,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  itemTypes: string[];
  service?: ServiceRecord;
  /** Whether the reminder days are chosen here, for where a service has no reminder page of its own. */
  showDays: boolean;
  /** Adds a second step for the reminders, which starts from these settings. Nothing is saved before its end. */
  reminderStep?: ReminderSettings;
}) {
  const [state, submit, pending] = useActionState(action, { errors: [], values: {} });
  const [values, setValues] = useState<Values>({
    name: service?.name ?? "",
    itemType: service?.itemType ?? "",
    expiryDate: toDate(service?.expiryDate),
    recipients: { emails: service?.recipients ?? [], draft: "" },
    oneTimeReminderDate: toDate(service?.oneTimeReminderDate),
    notes: service?.notes ?? "",
    provider: service?.provider ?? "",
    issueDate: toDate(service?.issueDate),
    responsibleEmail: service?.responsibleEmail ?? "",
    renewalCost: service?.renewalCost?.toString() ?? "",
    renewalUrl: service?.renewalUrl ?? "",
  });
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(
      service &&
        (service.provider ||
          service.issueDate ||
          service.responsibleEmail ||
          service.renewalCost !== null ||
          service.renewalUrl),
    ),
  );
  // Errors first appear on submit, then update as the user corrects them.
  const [submitted, setSubmitted] = useState(false);
  const errors = submitted ? validate(values) : {};
  const formRef = useRef<HTMLFormElement>(null);
  const [onReminders, setOnReminders] = useState(false);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const remindersHeading = useRef<HTMLHeadingElement>(null);

  const set = <K extends keyof Values>(name: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [name]: value }));

  const goTo = (reminders: boolean) => {
    flushSync(() => setOnReminders(reminders));
    // Also scrolls to the top of the step.
    (reminders ? remindersHeading : detailsHeading).current?.focus();
  };

  /** Saves both steps together. */
  const submitWithReminders = (previous: FormState, reminders: FormData) => {
    for (const [name, value] of toFormData(values, [])) reminders.set(name, value);
    return action(previous, reminders);
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    // The day picker keeps its own selection. It shows its message and takes the focus when it is checked.
    const form = event.currentTarget;
    const dayInputs = [...form.querySelectorAll<HTMLInputElement>('input[name="daysBefore"]')];
    const daysValid = dayInputs.every((input) => input.checkValidity());
    // Includes an email that was typed but not added yet, so that saving never loses it.
    const complete = { ...values, recipients: addDraft(values.recipients) };
    const found = validate(complete);
    if (Object.values(found).some(Boolean)) {
      flushSync(() => {
        // A field in a closed section can't be seen or focused.
        if (found.issueDate || found.renewalCost || found.renewalUrl) setDetailsOpen(true);
        setValues(complete);
        setSubmitted(true);
      });
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      // A date field can't be focused itself, only its day, month and year parts.
      (invalid?.querySelector<HTMLElement>('[role="spinbutton"]') ?? invalid)?.focus();
      return;
    }
    setValues(complete);
    if (!daysValid) return;
    if (reminderStep) return goTo(true);
    const daysBefore = new FormData(form).getAll("daysBefore");
    startTransition(() => submit(toFormData(complete, daysBefore)));
  };

  const help = (name: keyof Values, hint?: string) => ({
    error: Boolean(errors[name]),
    helperText: errors[name] ?? hint,
  });

  const details = (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <Stack component="form" ref={formRef} onSubmit={onSubmit} noValidate spacing={2.5}>
        {state.errors.length > 0 && (
          <Alert severity="error">
            {state.errors.map((error) => (
              <div key={error}>{error}</div>
            ))}
          </Alert>
        )}
        <Box sx={{ containerType: "inline-size" }}>
          <Box sx={COLUMNS}>
            <Stack spacing={2.5}>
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
              helperText={errors.itemType ?? "Search the list, or choose Other to add a new one."}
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
                      service && "To renew, use “Mark as renewed”. Change the date here only to correct it.",
                    ),
                  },
                }}
              />
              <DateChoices
                label={service ? "Extend the current expiry date" : "Quick expiry dates"}
                choices={expiryChoices(service?.expiryDate)}
                value={values.expiryDate}
                onChoose={(date) => set("expiryDate", date)}
              />
            </div>
            </Stack>
            <Stack spacing={2.5}>
            <EmailChips
              value={values.recipients}
              onChange={(value) => set("recipients", value)}
              error={values.recipients.error ?? errors.recipients}
              hint="Who handles this service. Press Enter after each email."
            />
            {showDays && (
              <Box sx={{ padding: 2, border: "1px solid var(--primary)", borderRadius: "12px", backgroundColor: "var(--primary-soft)" }}>
                <DayPicker
                  id="daysBefore"
                  name="daysBefore"
                  label="Remind before expiry *"
                  hint="Only for this service. Select 1 to 10. One is also sent on the expiry day, and days already past are skipped."
                  defaultDays={service?.daysBefore ?? []}
                />
              </Box>
            )}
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
            </Stack>
          </Box>
          <Box
            component="details"
            sx={{ marginTop: 2.5 }}
            open={detailsOpen}
            onToggle={(event: React.SyntheticEvent<HTMLDetailsElement>) => setDetailsOpen(event.currentTarget.open)}
          >
            <Box component="summary" sx={{ cursor: "pointer", fontWeight: 600 }}>
              More details (optional)
            </Box>
            <Box sx={{ ...COLUMNS, marginTop: 2.5 }}>
              <TextField
                label="Provider"
                name="provider"
                autoComplete="off"
                value={values.provider}
                onChange={(event) => set("provider", event.target.value)}
                slotProps={{ htmlInput: { maxLength: 120 } }}
                {...help("provider", "Who it is bought from, such as GoDaddy or Let’s Encrypt")}
              />
              <DatePicker
                sx={{ width: "100%" }}
                label="Issue date"
                value={values.issueDate}
                onChange={(date) => set("issueDate", date)}
                minDate={MIN_DATE}
                maxDate={values.expiryDate?.isValid() ? values.expiryDate : MAX_DATE}
                views={["year", "month", "day"]}
                openTo="day"
                slotProps={{
                  field: { clearable: true },
                  textField: help("issueDate", "When it was issued or bought."),
                }}
              />
              <TextField
                select
                label="Responsible person"
                value={responsibleFor(values)}
                onChange={(event) => set("responsibleEmail", event.target.value)}
                {...help("responsibleEmail", "Chosen from the reminder emails above, and named in each reminder.")}
              >
                <MenuItem value="">Not set</MenuItem>
                {values.recipients.emails.map((email) => (
                  <MenuItem key={email} value={email}>
                    {email}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Renewal cost in ₹"
                name="renewalCost"
                autoComplete="off"
                value={values.renewalCost}
                onChange={(event) => set("renewalCost", event.target.value)}
                slotProps={{ htmlInput: { inputMode: "decimal", maxLength: 20 } }}
                {...help("renewalCost", "What you expect to pay next time.")}
              />
              <TextField
                label="Renewal link"
                name="renewalUrl"
                type="url"
                autoComplete="off"
                value={values.renewalUrl}
                onChange={(event) => set("renewalUrl", event.target.value)}
                slotProps={{ htmlInput: { maxLength: 2000 } }}
                {...help("renewalUrl", "The page where you renew it. Included in each reminder.")}
              />
            </Box>
          </Box>
        </Box>
        <Button type="submit" variant="contained" size="large" loading={pending} loadingPosition="start">
          {pending ? "Saving…" : service ? "Save service" : reminderStep ? "Next: Reminder" : "Add service"}
        </Button>
      </Stack>
    </LocalizationProvider>
  );
  if (!reminderStep) return details;

  // Both steps stay on the page, so that going back and forth keeps what was entered.
  return (
    <>
      <div hidden={onReminders}>
        <h2 ref={detailsHeading} tabIndex={-1} style={{ outline: "none" }}>
          Step 1 of 2: Service details
        </h2>
        {details}
      </div>
      <div hidden={!onReminders}>
        <Button onClick={() => goTo(false)} sx={{ marginLeft: "-8px", marginBottom: 1 }}>
          Back to service details
        </Button>
        <h2 ref={remindersHeading} tabIndex={-1} style={{ outline: "none" }}>
          Step 2 of 2: Reminder for {values.name.trim()}
        </h2>
        <Box component="p" sx={{ color: "text.secondary" }}>
          The service is added when you finish this step. The time and the reminders after expiry apply to every service
          in the project.
        </Box>
        <ReminderSettingsForm
          settings={reminderStep}
          daysBefore={[]}
          action={submitWithReminders}
          submitLabel="Add service"
        />
      </div>
    </>
  );
}
