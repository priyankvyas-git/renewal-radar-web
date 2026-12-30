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
import TextField from "@mui/material/TextField";

/** The standard types. A project's own types share one icon. */
const ICONS: Record<string, typeof Language> = {
  domain: Language,
  server: DnsOutlined,
  "ssl certificate": LockOutlined,
};
const iconFor = (type: string) => ICONS[type.toLowerCase()] ?? CategoryOutlined;

const MIN_LENGTH = 2;
const filter = createFilterOptions<string>();

/**
 * A searchable list of types. A new type has to be added on purpose, by choosing "Add", because the API keeps every
 * new one for the whole project.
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
  const options = !value || itemTypes.includes(value) ? itemTypes : [...itemTypes, value];
  const SelectedIcon = iconFor(value);

  return (
    <Autocomplete
      options={options}
      value={value || null}
      onChange={(_event, next) => onChange(next ?? "")}
      autoHighlight
      noOptionsText="Type at least 2 characters to add a new type"
      filterOptions={(all, state) => {
        const typed = state.inputValue.trim();
        const exists = all.some((option) => option.toLowerCase() === typed.toLowerCase());
        const matches = filter(all, state);
        return typed.length < MIN_LENGTH || exists ? matches : [...matches, typed];
      }}
      renderOption={({ key, ...props }, option, { selected }) => {
        const isNew = !options.includes(option);
        const Icon = isNew ? AddCircleOutlined : iconFor(option);
        return (
          <Box component="li" key={key} {...props} sx={{ gap: 1.5, overflowWrap: "anywhere" }}>
            <Icon fontSize="small" color={isNew || selected ? "primary" : "action"} />
            <Box sx={{ flex: 1, color: isNew ? "primary.main" : undefined, fontWeight: isNew || selected ? 600 : 400 }}>
              {isNew ? `Add “${option}”` : option}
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
          error={error}
          helperText={helperText}
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps.input,
              startAdornment: value && (
                <InputAdornment position="start" sx={{ marginLeft: 1, marginRight: 0.5 }}>
                  <SelectedIcon fontSize="small" color="primary" />
                </InputAdornment>
              ),
            },
            htmlInput: { ...params.slotProps.htmlInput, maxLength: 80 },
          }}
        />
      )}
    />
  );
}
