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
import type { FormState } from "@/components/form";
import type { ServiceRecord } from "@/lib/api";
import { earliestExpiry, MIN_EXPIRY_DAYS, today } from "@/lib/format-date";
import { limitMessage } from "@/lib/limit-message";
import { nameError, tidySpaces } from "@/lib/name-rules";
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
const COLUMN = {
  display: "grid",
  gap: 2.5,
  alignItems: "start",
  gridTemplateColumns: "minmax(0, 1fr)",
  "@container (min-width: 620px)": {
    gridRow: "span 3",
    gridTemplateRows: "subgrid",
  },
};

type Values = {
  name: string;
  itemType: string;
  expiryDate: Dayjs | null;
  recipients: EmailList;
  notes: string;
  provider: string;
  issueDate: Dayjs | null;
  /** Empty if nobody is chosen. */
  responsibleEmail: string;
  renewalCost: string;
  renewalUrl: string;
};

/** The most characters each field takes. The API enforces the same limits, except for the cost. */
const MAX_LENGTHS = {
  name: 100,
  notes: 500,
  provider: 80,
  renewalCost: 20,
  renewalUrl: 500,
};
type Errors = Partial<Record<keyof Values, string>>;

function textError(value: string, label: string, min: number) {
  const { length } = value.trim();
  if (length === 0) return `${label} is required.`;
  if (length < min) return `${label} must be at least ${min} characters.`;
  return nameError(value, label, "letterOrNumber");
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
  if (
    date.isBefore(earliestExpiry(), "day") &&
    !(current && date.isSame(current, "day"))
  )
    return `The expiry date must be at least ${MIN_EXPIRY_DAYS} days from today.`;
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
    issueDate: issueDateError(values),
    renewalCost:
      parseRupees(values.renewalCost) === undefined
        ? "Enter an amount such as 2000 or 1999.50, with up to 10 digits before the decimal point."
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
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  itemTypes: string[];
  service?: ServiceRecord;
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
  const errors = submitted ? validate(values, service?.expiryDate) : {};
  const formRef = useRef<HTMLFormElement>(null);

  const set = <K extends keyof Values>(name: K, value: Values[K]) =>
    setValues((current) => ({ ...current, [name]: value }));

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    // Includes an email that was typed but not added yet, so that saving never loses it.
    const complete = {
      ...values,
      name: tidySpaces(values.name),
      itemType: tidySpaces(values.itemType),
      recipients: addDraft(values.recipients),
    };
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
    const data = toFormData(complete);
    // An extra reminder can no longer be set here, but the API clears one set earlier unless it is sent back. It has to be
    // before the expiry date, so it is dropped if that moves to the same day or earlier.
    const extra = service?.oneTimeReminderDate;
    if (extra && complete.expiryDate?.isAfter(extra, "day"))
      data.set("oneTimeReminderDate", extra);
    startTransition(() => submit(data));
  };

  const help = (name: keyof Values, hint?: string) => ({
    error: Boolean(errors[name]),
    helperText: errors[name] ?? hint,
  });
  const limitedHelp = (name: keyof typeof MAX_LENGTHS, hint: string) =>
    help(name, limitMessage(values[name], MAX_LENGTHS[name]) ?? hint);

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
            <Box sx={COLUMN}>
              <TextField
                label="Service name"
                name="name"
                required
                autoComplete="off"
                value={values.name}
                onChange={(event) => set("name", event.target.value)}
                slotProps={{ htmlInput: { maxLength: MAX_LENGTHS.name } }}
                {...limitedHelp(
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
                        service && "Change the date here only to correct it.",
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
            <Box sx={COLUMN}>
              <EmailChips
                value={values.recipients}
                onChange={(value) => set("recipients", value)}
                error={values.recipients.error ?? errors.recipients}
                hint="Who handles this service. Press Enter after each email."
              />
              <TextField
                label="Notes (optional)"
                name="notes"
                multiline
                minRows={3}
                // Beside the type and the expiry date, so that no gap opens next to them.
                sx={{ "@container (min-width: 620px)": { gridRow: "span 2" } }}
                autoComplete="off"
                value={values.notes}
                onChange={(event) => set("notes", event.target.value)}
                slotProps={{ htmlInput: { maxLength: MAX_LENGTHS.notes } }}
                {...limitedHelp(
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
                slotProps={{ htmlInput: { maxLength: MAX_LENGTHS.provider } }}
                {...limitedHelp(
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
                  htmlInput: {
                    inputMode: "decimal",
                    maxLength: MAX_LENGTHS.renewalCost,
                  },
                }}
                {...limitedHelp(
                  "renewalCost",
                  "What you expect to pay next time.",
                )}
              />
              <TextField
                label="Renewal link"
                name="renewalUrl"
                type="url"
                autoComplete="off"
                value={values.renewalUrl}
                onChange={(event) => set("renewalUrl", event.target.value)}
                slotProps={{ htmlInput: { maxLength: MAX_LENGTHS.renewalUrl } }}
                {...limitedHelp(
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
          {pending ? "Saving…" : service ? "Save service" : "Next: Reminder"}
        </Button>
      </Stack>
    </LocalizationProvider>
  );
}
