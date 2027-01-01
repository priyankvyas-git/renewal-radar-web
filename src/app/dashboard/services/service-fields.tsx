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
import {
  AfterExpirySwitch,
  ReminderTimeField,
} from "@/components/reminder-time-fields";
import type { ReminderSettings, ServiceRecord } from "@/lib/api";
import { earliestExpiry, MIN_EXPIRY_DAYS, today } from "@/lib/format-date";
import { parseRupees } from "@/lib/rupees";
import { DateChoices } from "./date-choices";
import { addDraft, EmailChips, type EmailList } from "./email-chips";
import { TypePicker } from "./type-picker";

const MIN_DATE = dayjs("2000-01-01");
const MAX_DATE = dayjs("2099-12-31");

type Period = [amount: number, unit: "week" | "month" | "year"];
const EXPIRY_PERIODS: Period[] = [
  [1, "month"],
  [3, "month"],
  [6, "month"],
  [1, "year"],
  [2, "year"],
];
const REMINDER_PERIODS: Period[] = [
  [1, "week"],
  [2, "week"],
  [1, "month"],
  [2, "month"],
];

const describe = ([amount, unit]: Period) =>
  `${amount} ${unit}${amount === 1 ? "" : "s"}`;

/** A renewal runs from the current expiry date, a new service from today. */
const expiryChoices = (current?: string) =>
  EXPIRY_PERIODS.map((period) => {
    const date = dayjs(current ?? today()).add(...period);
    return {
      label: `${current ? "+" : "In "}${describe(period)}`,
      date,
      disabled: date.isBefore(earliestExpiry(), "day"),
    };
  });

const reminderChoices = (expiryDate: Dayjs) =>
  REMINDER_PERIODS.map((period) => {
    const date = expiryDate.subtract(...period);
    return {
      label: `${describe(period)} before`,
      date,
      disabled: date.isBefore(dayjs(), "day"),
    };
  });

/** Two columns where the form has the room, which depends on its panel and not on the screen. */
const COLUMNS = {
  display: "grid",
  gap: 2.5,
  alignItems: "start",
  gridTemplateColumns: "minmax(0, 1fr)",
  "@container (min-width: 620px)": {
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    columnGap: 4,
  },
};

/** One of the two columns. They share their rows, so that fields stay level when one beside them grows. */
const column = (rows: number) => ({
  display: "grid",
  gap: 2.5,
  alignItems: "start",
  gridTemplateColumns: "minmax(0, 1fr)",
  "@container (min-width: 620px)": {
    gridRow: `span ${rows}`,
    gridTemplateRows: "subgrid",
  },
});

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
  if (
    date &&
    (!date.isValid() ||
      date.isBefore(MIN_DATE, "day") ||
      date.isAfter(MAX_DATE, "day"))
  )
    return "Enter a valid date.";
}

/** A service that has expired or soon will can keep its `current` date, so that its other details can still be changed. */
function expiryDateError(date: Dayjs | null, current?: string) {
  if (!date) return "Expiry date is required.";
  const error = dateError(date);
  if (error) return error;
  if (date.isBefore(earliestExpiry(), "day") && !(current && date.isSame(current, "day")))
    return `The expiry date must be at least ${MIN_EXPIRY_DAYS} days from today.`;
}

function reminderDateError({ oneTimeReminderDate: date, expiryDate }: Values) {
  if (
    date?.isValid() &&
    expiryDate?.isValid() &&
    !date.isBefore(expiryDate, "day")
  )
    return "Choose a date before the expiry date.";
  return dateError(date);
}

function issueDateError({ issueDate: date, expiryDate }: Values) {
  if (
    date?.isValid() &&
    expiryDate?.isValid() &&
    date.isAfter(expiryDate, "day")
  )
    return "The issue date can’t be after the expiry date.";
  return dateError(date);
}

function urlError(text: string) {
  const url = text.trim();
  if (url && !(/^https?:\/\//i.test(url) && URL.canParse(url)))
    return "Enter a full link, starting with https://.";
}

/** Someone who no longer receives the reminders can't stay responsible. */
const responsibleFor = ({ responsibleEmail, recipients }: Values) =>
  recipients.emails.includes(responsibleEmail) ? responsibleEmail : "";

/** The API checks everything again. */
function validate(values: Values, currentExpiry?: string): Errors {
  return {
    name: textError(values.name, "Service name", 2),
    itemType: values.itemType.trim()
      ? textError(values.itemType, "Type", 2)
      : "Choose a type, or add a new one.",
    expiryDate: expiryDateError(values.expiryDate, currentExpiry),
    recipients:
      values.recipients.error ??
      (values.recipients.emails.length === 0
        ? "Add at least one reminder email."
        : undefined),
    oneTimeReminderDate: reminderDateError(values),
    issueDate: issueDateError(values),
    renewalCost:
      parseRupees(values.renewalCost) === undefined
        ? "Enter an amount such as 2000 or 1999.50."
        : undefined,
    renewalUrl: urlError(values.renewalUrl),
  };
}

const toDate = (iso?: string | null) => (iso ? dayjs(iso) : null);

function toFormData(all: Values) {
  const { recipients, ...values } = {
    ...all,
    responsibleEmail: responsibleFor(all),
  };
  const form = new FormData();
  form.set("recipients", recipients.emails.join(","));
  for (const [name, value] of Object.entries(values))
    form.set(
      name,
      dayjs.isDayjs(value) ? value.format("YYYY-MM-DD") : String(value ?? ""),
    );
  return form;
}

export function ServiceFields({
  action,
  itemTypes,
  service,
  reminders,
  reminderStep,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  itemTypes: string[];
  service?: ServiceRecord;
  /** What the reminder settings start as, for where they are chosen here because a service has no reminder page. */
  reminders?: ReminderSettings;
  /** Whether saving leads on to a second step, where the reminder is set. */
  reminderStep?: boolean;
}) {
  const [state, submit, pending] = useActionState(action, {
    errors: [],
    values: {},
  });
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
  const [reminderTime, setReminderTime] = useState(reminders?.reminderTime ?? "");
  const [afterExpiry, setAfterExpiry] = useState(reminders?.remindAfterExpiry ?? false);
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
  const errors = submitted ? validate(values, service?.expiryDate) : {};
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Values>(name: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [name]: value }));

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    // These show their own messages and take the focus when they are checked. The day picker also keeps its own selection.
    const form = event.currentTarget;
    const reminderInputs = [
      ...form.querySelectorAll<HTMLInputElement>(
        'input:is([name="daysBefore"], [name="reminderTime"])',
      ),
    ];
    const remindersValid = reminderInputs.every((input) =>
      input.checkValidity(),
    );
    // Includes an email that was typed but not added yet, so that saving never loses it.
    const complete = { ...values, recipients: addDraft(values.recipients) };
    const found = validate(complete, service?.expiryDate);
    if (Object.values(found).some(Boolean)) {
      flushSync(() => {
        // A field in a closed section can't be seen or focused.
        if (found.issueDate || found.renewalCost || found.renewalUrl)
          setDetailsOpen(true);
        setValues(complete);
        setSubmitted(true);
      });
      const invalid = formRef.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"]',
      );
      // A date field can't be focused itself, only its day, month and year parts.
      (
        invalid?.querySelector<HTMLElement>('[role="spinbutton"]') ?? invalid
      )?.focus();
      return;
    }
    setValues(complete);
    if (!remindersValid) return;
    const data = toFormData(complete);
    if (reminders) {
      for (const day of new FormData(form).getAll("daysBefore"))
        data.append("daysBefore", day);
      data.set("reminderTime", reminderTime);
      data.set("remindAfterExpiry", afterExpiry ? "on" : "");
    }
    startTransition(() => submit(data));
  };

  const help = (name: keyof Values, hint?: string) => ({
    error: Boolean(errors[name]),
    helperText: errors[name] ?? hint,
  });

  // The reminder settings are tall, so they take two rows, and the fields after it have nothing beside them.
  const rows = reminders ? (service ? 5 : 4) : 3;

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <Stack
        component="form"
        ref={formRef}
        onSubmit={onSubmit}
        noValidate
        spacing={2.5}
      >
        {state.errors.length > 0 && (
          <Alert severity="error">
            {state.errors.map((error) => (
              <div key={error}>{error}</div>
            ))}
          </Alert>
        )}
        <Box sx={{ containerType: "inline-size" }}>
          <Box sx={COLUMNS}>
            <Box sx={column(rows)}>
              <TextField
                label="Service name"
                name="name"
                required
                autoComplete="off"
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
                slotProps={{ htmlInput: { maxLength: 200 } }}
                {...help(
                  "name",
                  "For example, example.com or Production server",
                )}
              />
              <TypePicker
                value={values.itemType}
                onChange={(value) => set("itemType", value)}
                itemTypes={itemTypes}
                error={Boolean(errors.itemType)}
                helperText={
                  errors.itemType ??
                  "Search the list, or choose Other to add a new one."
                }
              />
              <div>
                <DatePicker
                  sx={{ width: "100%" }}
                  label="Expiry date"
                  value={values.expiryDate}
                  onChange={(date) => set("expiryDate", date)}
                  minDate={dayjs(earliestExpiry())}
                  maxDate={MAX_DATE}
                  views={["year", "month", "day"]}
                  openTo="day"
                  slotProps={{
                    textField: {
                      required: true,
                      ...help(
                        "expiryDate",
                        service &&
                          "To renew, use “Mark as renewed”. Change the date here only to correct it.",
                      ),
                    },
                  }}
                />
                <DateChoices
                  label={
                    service
                      ? "Extend the current expiry date"
                      : "Quick expiry dates"
                  }
                  choices={expiryChoices(service?.expiryDate)}
                  value={values.expiryDate}
                  onChoose={(date) => set("expiryDate", date)}
                />
              </div>
            </Box>
            <Box sx={column(rows)}>
              <EmailChips
                value={values.recipients}
                onChange={(value) => set("recipients", value)}
                error={values.recipients.error ?? errors.recipients}
                hint="Who handles this service. Press Enter after each email."
              />
              {reminders && (
                <Box
                  sx={{
                    display: "grid",
                    gap: 2.5,
                    padding: 2,
                    border: "1px solid var(--primary)",
                    borderRadius: "12px",
                    backgroundColor: "var(--primary-soft)",
                    "@container (min-width: 620px)": { gridRow: "span 2" },
                  }}
                >
                  <DayPicker
                    id="daysBefore"
                    name="daysBefore"
                    label="Remind before expiry *"
                    hint="Select 1 to 10. One is also sent on the expiry day, and days already past are skipped."
                    defaultDays={service?.daysBefore ?? []}
                  />
                  <ReminderTimeField
                    value={reminderTime}
                    onChange={setReminderTime}
                  />
                  <AfterExpirySwitch
                    checked={afterExpiry}
                    onChange={setAfterExpiry}
                  />
                </Box>
              )}
              {/* Left out when adding a service, where the reminder days are enough. */}
              {service && (
                <div>
                  <DatePicker
                    sx={{ width: "100%" }}
                    label="Other reminder date (optional)"
                    value={values.oneTimeReminderDate}
                    onChange={(date) => set("oneTimeReminderDate", date)}
                    minDate={dayjs()}
                    maxDate={
                      values.expiryDate?.isValid()
                        ? values.expiryDate.subtract(1, "day")
                        : MAX_DATE
                    }
                    views={["year", "month", "day"]}
                    openTo="day"
                    slotProps={{
                      field: { clearable: true },
                      textField: help(
                        "oneTimeReminderDate",
                        "One extra reminder, sent only once on this date at this service’s reminder time. Must be before the expiry date.",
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
              )}
              <TextField
                label="Notes (optional)"
                name="notes"
                multiline
                minRows={3}
                sx={
                  // Takes the row left free by the other reminder date, so that no gap opens beside it.
                  service || reminders
                    ? undefined
                    : {
                        "@container (min-width: 620px)": { gridRow: "span 2" },
                      }
                }
                autoComplete="off"
                value={values.notes}
                onChange={(event) => set("notes", event.target.value)}
                slotProps={{ htmlInput: { maxLength: 2000 } }}
                {...help(
                  "notes",
                  "Don’t store passwords or other login details here.",
                )}
              />
            </Box>
          </Box>
          <Box
            component="details"
            sx={{ marginTop: 2.5 }}
            open={detailsOpen}
            onToggle={(event: React.SyntheticEvent<HTMLDetailsElement>) =>
              setDetailsOpen(event.currentTarget.open)
            }
          >
            <Box
              component="summary"
              sx={{ cursor: "pointer", fontWeight: 600 }}
            >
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
                {...help(
                  "provider",
                  "Who it is bought from, such as GoDaddy or Let’s Encrypt",
                )}
              />
              <DatePicker
                sx={{ width: "100%" }}
                label="Issue date"
                value={values.issueDate}
                onChange={(date) => set("issueDate", date)}
                minDate={MIN_DATE}
                maxDate={
                  values.expiryDate?.isValid() ? values.expiryDate : MAX_DATE
                }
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
                onChange={(event) =>
                  set("responsibleEmail", event.target.value)
                }
                {...help(
                  "responsibleEmail",
                  "Chosen from the Recipients Email above, and named in each reminder.",
                )}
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
                slotProps={{
                  htmlInput: { inputMode: "decimal", maxLength: 20 },
                }}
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
                {...help(
                  "renewalUrl",
                  "The page where you renew it. Included in each reminder.",
                )}
              />
            </Box>
          </Box>
        </Box>
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={pending}
          loadingPosition="start"
        >
          {pending
            ? "Saving…"
            : service
              ? "Save service"
              : reminderStep
                ? "Next: Reminder"
                : "Add service"}
        </Button>
      </Stack>
    </LocalizationProvider>
  );
}
