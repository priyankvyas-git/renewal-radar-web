"use client";

import { useRef, useState } from "react";
import styles from "./day-picker.module.css";

const COMMON_DAYS = [1, 3, 7, 15, 30, 60, 90];

// The API enforces the same limits.
const MAX_DAY = 365;
const MAX_SELECTED = 10;

const NONE_SELECTED = "Select at least one reminder day.";
const NOT_A_DAY = `Enter a whole number of days from 1 to ${MAX_DAY}.`;
const TOO_MANY = `You can select up to ${MAX_SELECTED} days. Remove one to add another.`;

const describe = (day: number) => `${day} ${day === 1 ? "day" : "days"}`;

/**
 * Lets the user pick common numbers of days, or add their own. Each picked day is submitted under `name`, as is a
 * day that was typed but not added yet, so that saving never loses it.
 */
export function DayPicker({
  id,
  name,
  label,
  hint,
  defaultDays,
  onChange,
}: {
  id: string;
  name: string;
  label: string;
  hint?: string;
  defaultDays: number[];
  /** Called with the selected days whenever they change. */
  onChange?: (days: number[]) => void;
}) {
  const [selected, setSelected] = useState(defaultDays);
  const [days, setDays] = useState(() => sortedDays([...COMMON_DAYS, ...defaultDays]));
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [typedInvalid, setTypedInvalid] = useState(false);
  const typedInput = useRef<HTMLInputElement>(null);

  function showError(message: string, fromTyped = false) {
    setError(message);
    setTypedInvalid(fromTyped);
  }

  function select(next: number[]) {
    setSelected(next);
    onChange?.(next);
  }

  function toggle(day: number) {
    if (selected.includes(day)) {
      select(selected.filter((other) => other !== day));
    } else if (selected.length + (typed ? 1 : 0) >= MAX_SELECTED) {
      return showError(TOO_MANY);
    } else {
      select([...selected, day]);
    }
    showError("");
  }

  function addTyped() {
    const input = typedInput.current!;
    input.focus();
    if (!input.value || !input.validity.valid) return showError(NOT_A_DAY, true);
    const day = Number(input.value);
    if (selected.includes(day)) return showError(`${describe(day)} is already selected.`, true);
    if (selected.length >= MAX_SELECTED) return showError(TOO_MANY, true);
    setDays(sortedDays([...days, day]));
    select([...selected, day]);
    setTyped("");
    showError("");
  }

  /** Shows our own message instead of the browser's popup. */
  function onInvalid(event: React.InvalidEvent<HTMLInputElement>, message: string, fromTyped = false) {
    event.preventDefault();
    event.currentTarget.focus();
    showError(message, fromTyped);
  }

  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset className={styles.picker} aria-describedby={describedBy}>
      <legend>{label}</legend>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      <div className={styles.days}>
        {days.map((day, index) => (
          <label key={day} className={styles.day}>
            <input
              type="checkbox"
              name={name}
              value={day}
              checked={selected.includes(day)}
              // Stops the form being submitted with no days at all.
              required={index === 0 && selected.length === 0 && !typed}
              onChange={() => toggle(day)}
              onInvalid={(event) => onInvalid(event, NONE_SELECTED)}
            />
            {describe(day)}
          </label>
        ))}
      </div>
      <div className={styles.custom}>
        <label htmlFor={`${id}-custom`}>Add your own (days before expiry)</label>
        <input
          ref={typedInput}
          id={`${id}-custom`}
          type="number"
          name={name}
          min={1}
          max={MAX_DAY}
          step={1}
          autoComplete="off"
          value={typed}
          aria-invalid={typedInvalid}
          aria-describedby={typedInvalid ? `${id}-error` : undefined}
          onChange={(event) => {
            setTyped(event.currentTarget.value);
            showError("");
          }}
          onKeyDown={(event) => {
            // Enter adds the day rather than saving the form.
            if (event.key !== "Enter") return;
            event.preventDefault();
            addTyped();
          }}
          onInvalid={(event) => onInvalid(event, NOT_A_DAY, true)}
        />
        <button type="button" className="button secondary" onClick={addTyped}>
          Add
        </button>
      </div>
      <div role="alert" id={`${id}-error`} className={styles.error}>
        {error}
      </div>
    </fieldset>
  );
}

const sortedDays = (days: number[]) => [...new Set(days)].sort((a, b) => a - b);
