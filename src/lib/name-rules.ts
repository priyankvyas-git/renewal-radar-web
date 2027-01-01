/** What a name needs at least one of, in any language. The API checks the same. */
const NEEDS = {
  letter: { characters: String.raw`\p{L}`, text: "letter" },
  letterOrNumber: { characters: String.raw`[\p{L}\p{N}]`, text: "letter or number" },
};
/** "letter" is for people. Things such as projects can also be named with only a number. */
export type NameRule = keyof typeof NEEDS;

/** For an input's `pattern`. */
export const namePattern = (rule: NameRule) => `.*${NEEDS[rule].characters}.*`;

export const nameRuleMessage = (label: string, rule: NameRule) =>
  `${label} must contain at least one ${NEEDS[rule].text}.`;

export const nameError = (name: string, label: string, rule: NameRule) =>
  new RegExp(NEEDS[rule].characters, "u").test(name) ? undefined : nameRuleMessage(label, rule);

/** Trims a name and turns each run of spaces inside it into one, as the API does. */
export const tidySpaces = (name: string) => name.trim().replace(/\s+/g, " ");
