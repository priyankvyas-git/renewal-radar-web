"use client";

import Close from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import { useRef } from "react";
import { EMAIL_PATTERN } from "@/lib/email-pattern";
import { limitMessage } from "@/lib/limit-message";

// The API enforces the same limits.
const MAX_EMAILS = 10;
const MAX_LENGTH = 100;
const EMAIL = new RegExp(`^${EMAIL_PATTERN}$`);

/** Cuts each email to the longest allowed, but not the whole text, because a pasted list can be longer. */
const limitEach = (text: string) =>
  text.replace(/[^\s,;]+/g, (email) => email.slice(0, MAX_LENGTH));

/** The emails added so far, and the text typed but not added yet. */
export type EmailList = { emails: string[]; draft: string; error?: string };

/** Turns the typed text into emails, ignoring repeats. A pasted list can be split by commas, semicolons or spaces. */
export function addDraft({ emails, draft }: EmailList): EmailList {
  const typed = draft
    .toLowerCase()
    .split(/[\s,;]+/)
    .filter(Boolean);
  const invalid = typed.find(
    (email) => email.length > MAX_LENGTH || !EMAIL.test(email),
  );
  if (invalid)
    return {
      emails,
      draft,
      error: `“${invalid}” is not a valid email address.`,
    };
  const next = [...new Set([...emails, ...typed])];
  if (next.length > MAX_EMAILS)
    return { emails, draft, error: `Add up to ${MAX_EMAILS} emails.` };
  return { emails: next, draft: "" };
}

export function EmailChips({
  value,
  onChange,
  error,
  hint,
}: {
  value: EmailList;
  onChange: (value: EmailList) => void;
  error?: string;
  hint: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const { emails, draft } = value;
  const full = emails.length >= MAX_EMAILS;
  const longest = draft
    .split(/[\s,;]+/)
    .reduce((a, b) => (b.length > a.length ? b : a), "");

  const add = () => {
    onChange(addDraft(value));
    input.current?.focus();
  };

  return (
    <div>
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
        <TextField
          fullWidth
          label={`Recipients Email (${emails.length}/${MAX_EMAILS})`}
          required
          autoComplete="off"
          placeholder="name@example.com"
          inputRef={input}
          value={draft}
          onChange={(event) =>
            onChange({ emails, draft: limitEach(event.target.value) })
          }
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== ",") return;
            event.preventDefault();
            add();
          }}
          error={Boolean(error)}
          helperText={
            error ??
            (full
              ? "That’s the most you can add. Remove one to add another."
              : (limitMessage(longest, MAX_LENGTH) ?? hint))
          }
          slotProps={{ htmlInput: { inputMode: "email" } }}
        />
        <Button
          variant="outlined"
          onClick={add}
          disabled={full || !draft.trim()}
          sx={{ height: 56 }}
        >
          Add
        </Button>
      </Box>
      {emails.length > 0 && (
        <Box
          component="ul"
          aria-label="Recipients Email added"
          sx={{
            display: "flex",
            flexWrap: "wrap",
            gap: 1,
            margin: "12px 0 0",
            padding: 0,
            listStyle: "none",
          }}
        >
          {emails.map((email) => (
            <Box component="li" key={email} sx={{ maxWidth: "100%" }}>
              {/* The button is part of the label because MUI's own delete icon can't be reached with the keyboard. */}
              <Chip
                variant="outlined"
                label={
                  <>
                    {email}
                    <IconButton
                      size="small"
                      aria-label={`Remove ${email}`}
                      onClick={() => {
                        onChange({
                          emails: emails.filter((other) => other !== email),
                          draft,
                        });
                        input.current?.focus();
                      }}
                      sx={{ marginLeft: 0.5, padding: "4px" }}
                    >
                      <Close sx={{ fontSize: 16 }} />
                    </IconButton>
                  </>
                }
                sx={{
                  height: "auto",
                  maxWidth: "100%",
                  backgroundColor: "#dff0e8",
                  borderColor: "transparent",
                  fontSize: 14,
                  "& .MuiChip-label": {
                    display: "flex",
                    alignItems: "center",
                    padding: "3px 4px 3px 12px",
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                  },
                }}
              />
            </Box>
          ))}
        </Box>
      )}
    </div>
  );
}
