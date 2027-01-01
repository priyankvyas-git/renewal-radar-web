"use client";

import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import { useState } from "react";
import { formatTime, formatUtcTime } from "@/lib/format-time";
import styles from "./reminder-settings-form.module.css";

/** The API enforces the same limit. */
const LATEST_TIME = "23:00";

/** An India time, with the same time in UTC below it. Shows its own message when the browser finds it invalid. */
export function ReminderTimeField({ value, onChange }: { value: string; onChange: (time: string) => void }) {
  const [error, setError] = useState("");
  return (
    <TextField
      type="time"
      name="reminderTime"
      label="India time"
      required
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
        setError("");
      }}
      error={Boolean(error)}
      helperText={error || (value && `Same as ${formatUtcTime(value)}`)}
      sx={{ width: 220, maxWidth: "100%" }}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: {
          max: LATEST_TIME,
          onInvalid: (event: React.InvalidEvent<HTMLInputElement>) => {
            // Replaces the browser's popup, which also means focusing the field ourselves.
            event.preventDefault();
            const input = event.currentTarget;
            setError(
              input.validity.rangeOverflow
                ? `Choose a time no later than ${formatTime(LATEST_TIME)}.`
                : "Enter a valid time.",
            );
            if (input.form?.querySelector("input:invalid") === input) input.focus();
          },
        },
      }}
    />
  );
}

export function AfterExpirySwitch({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={styles.toggle}>
      <span>
        <strong>Keep reminding after expiry</strong>
        <span>Sends an email every day until the service is renewed.</span>
      </span>
      <Switch checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
