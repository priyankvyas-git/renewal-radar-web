"use client";

import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/en-gb";
import { useEffect, useRef, useState } from "react";

const VISUALLY_HIDDEN: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

type HiddenInputProps = Omit<React.ComponentProps<"input">, "onChange"> & {
  /** The full date, or "" while there is none. */
  date: string;
  onEdit: (input: HTMLInputElement) => void;
  ownerState?: unknown;
};

/**
 * The picker's hidden input, which is what the browser validates and submits. MUI passes the text on screen as `value`,
 * and that is the only sign of a partly typed date.
 */
function HiddenInput({ value: text, date, onEdit, ownerState: _, ref, ...props }: HiddenInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const lastText = useRef(text);

  useEffect(() => {
    input.current!.setCustomValidity(text && !date ? "Enter a valid date." : "");
    if (text === lastText.current) return;
    lastText.current = text;
    onEdit(input.current!);
  }, [text, date, onEdit]);

  return (
    <input
      {...props}
      ref={(element) => {
        input.current = element;
        if (typeof ref === "function") ref(element);
        else if (ref) ref.current = element;
      }}
      type="date"
      value={date}
      // Only the day, month and year parts can be seen.
      onFocus={(event) =>
        event.currentTarget.parentElement?.querySelector<HTMLElement>('[role="spinbutton"]')?.focus()
      }
      onChange={() => {}}
      style={VISUALLY_HIDDEN}
    />
  );
}

/**
 * The same date field as in the service form, for a form that the browser validates. Dates are text such as
 * "2027-03-31".
 */
export function DateInput({
  id,
  name,
  label,
  required,
  defaultValue,
  min,
  max,
  error,
  helperText,
  onChange,
  onInvalid,
}: {
  id: string;
  name: string;
  label: string;
  required: boolean;
  defaultValue?: string;
  min?: string;
  max?: string;
  error: boolean;
  helperText?: string;
  /** Called after each edit with the input to validate. */
  onChange: (input: HTMLInputElement) => void;
  onInvalid: (event: React.InvalidEvent<HTMLInputElement>) => void;
}) {
  const [date, setDate] = useState<Dayjs | null>(defaultValue ? dayjs(defaultValue) : null);

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
      <DatePicker
        sx={{ width: "100%" }}
        label={label}
        name={name}
        value={date}
        onChange={setDate}
        minDate={min ? dayjs(min) : undefined}
        maxDate={max ? dayjs(max) : undefined}
        views={["year", "month", "day"]}
        openTo="day"
        slotProps={{
          field: { clearable: !required },
          textField: {
            id,
            required,
            error,
            helperText,
            slots: { htmlInput: HiddenInput },
            slotProps: {
              inputLabel: { shrink: true },
              htmlInput: {
                date: date?.isValid() ? date.format("YYYY-MM-DD") : "",
                min,
                max,
                onInvalid,
                onEdit: onChange,
              } as object,
            },
          },
        }}
      />
    </LocalizationProvider>
  );
}
