import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import type { Dayjs } from "dayjs";

export type DateChoice = { label: string; date: Dayjs; disabled?: boolean };

/** One-click dates under a date field. They aren't MUI's picker shortcuts because those are missing on phones. */
export function DateChoices({
  label,
  choices,
  value,
  onChoose,
}: {
  label: string;
  choices: DateChoice[];
  value: Dayjs | null;
  onChoose: (date: Dayjs) => void;
}) {
  return (
    <Box role="group" aria-label={label} sx={{ display: "flex", flexWrap: "wrap", gap: 1, marginTop: 1 }}>
      {choices.map((choice) => {
        const chosen = Boolean(value?.isSame(choice.date, "day"));
        return (
          <Chip
            key={choice.label}
            label={choice.label}
            onClick={() => onChoose(choice.date)}
            disabled={choice.disabled}
            aria-pressed={chosen}
            color={chosen ? "primary" : "default"}
            variant={chosen ? "filled" : "outlined"}
          />
        );
      })}
    </Box>
  );
}
