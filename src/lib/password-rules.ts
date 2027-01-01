/** What a new password needs at least one of. */
const RULES = [
  { needs: "an uppercase letter", characters: "[A-Z]" },
  { needs: "a lowercase letter", characters: "[a-z]" },
  { needs: "a number", characters: "[0-9]" },
  {
    needs: "a special character such as @ or #",
    characters: String.raw`[^A-Za-z0-9\s]`,
  },
];

/** For an input's `pattern`. */
export const PASSWORD_PATTERN = `${RULES.map(({ characters }) => `(?=.*${characters})`).join("")}.*`;

export const PASSWORD_HINT =
  "At least 8 characters, with an uppercase letter, a lowercase letter, a number and a special character such as @ or #.";

/** Names only what is still missing. */
export function passwordError(password: string, label: string) {
  const missing = RULES.filter(
    ({ characters }) => !new RegExp(characters).test(password),
  );
  return `${label} also needs ${new Intl.ListFormat("en-GB").format(missing.map(({ needs }) => needs))}.`;
}
