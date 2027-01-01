"use client";

import AddCircleOutlined from "@mui/icons-material/AddCircleOutlined";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import Check from "@mui/icons-material/Check";
import DnsOutlined from "@mui/icons-material/DnsOutlined";
import Language from "@mui/icons-material/Language";
import LockOutlined from "@mui/icons-material/LockOutlined";
import Autocomplete, { createFilterOptions } from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useState } from "react";
import { limitMessage } from "@/lib/limit-message";

/** The standard types. A project's own types share one icon. */
const ICONS: Record<string, typeof Language> = {
  domain: Language,
  server: DnsOutlined,
  "ssl certificate": LockOutlined,
};
const iconFor = (type: string) => ICONS[type.toLowerCase()] ?? CategoryOutlined;

/** Can't clash with a real type, because the API trims names. */
const OTHER = " other";
const labelFor = (option: string) => (option === OTHER ? "Other (add a new one)" : option);

const MIN_LENGTH = 2;
const MAX_LENGTH = 50;
const filter = createFilterOptions<string>();

/**
 * A searchable list of types. A new type has to be added on purpose, by choosing "Add" or "Other", because the API
 * keeps every new one for the whole project. "Other" reveals a text box for it.
 */
export function TypePicker({
  value,
  onChange,
  itemTypes,
  error,
  helperText,
}: {
  value: string;
  onChange: (value: string) => void;
  itemTypes: string[];
  error: boolean;
  helperText: string;
}) {
  const [other, setOther] = useState(false);
  const [search, setSearch] = useState("");
  const known = other || !value || itemTypes.includes(value) ? itemTypes : [...itemTypes, value];
  const options = [...known, OTHER];
  const SelectedIcon = other ? AddCircleOutlined : iconFor(value);

  const picker = (
    <Autocomplete
      options={options}
      value={other ? OTHER : value || null}
      onChange={(_event, next) => {
        setOther(next === OTHER);
        onChange(next === OTHER ? "" : (next ?? ""));
      }}
      onInputChange={(_event, text) => setSearch(text)}
      getOptionLabel={labelFor}
      autoHighlight
      filterOptions={(_all, state) => {
        const typed = state.inputValue.trim();
        const exists = known.some((option) => option.toLowerCase() === typed.toLowerCase());
        const matches = filter(known, state);
        return typed.length < MIN_LENGTH || exists ? [...matches, OTHER] : [...matches, typed];
      }}
      renderOption={({ key, ...props }, option, { selected }) => {
        const isNew = !options.includes(option);
        const Icon = isNew || option === OTHER ? AddCircleOutlined : iconFor(option);
        return (
          <Box component="li" key={key} {...props} sx={{ gap: 1.5, overflowWrap: "anywhere" }}>
            <Icon fontSize="small" color={isNew || selected ? "primary" : "action"} />
            <Box sx={{ flex: 1, color: isNew ? "primary.main" : undefined, fontWeight: isNew || selected ? 600 : 400 }}>
              {isNew ? `Add “${option}”` : labelFor(option)}
            </Box>
            {selected && <Check fontSize="small" color="primary" />}
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Type"
          name="itemType"
          required
          error={!other && error}
          helperText={other ? undefined : error ? helperText : (limitMessage(search, MAX_LENGTH) ?? helperText)}
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps.input,
              startAdornment: (other || value) && (
                <InputAdornment position="start" sx={{ marginLeft: 1, marginRight: 0.5 }}>
                  <SelectedIcon fontSize="small" color="primary" />
                </InputAdornment>
              ),
            },
            htmlInput: { ...params.slotProps.htmlInput, maxLength: MAX_LENGTH },
          }}
        />
      )}
    />
  );

  return (
    <Stack spacing={2.5}>
      {picker}
      {other && (
        <TextField
          label="New type"
          required
          autoFocus
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          error={error}
          helperText={
            error
              ? helperText
              : (limitMessage(value, MAX_LENGTH) ?? "For example, Licence. It is kept for the whole project.")
          }
          slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
        />
      )}
    </Stack>
  );
}
