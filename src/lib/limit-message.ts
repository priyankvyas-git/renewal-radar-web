/** Explains why typing stops, once text is as long as its field allows. Undefined before that. */
export const limitMessage = (text: string, max: number) =>
  text.length >= max
    ? `You’ve reached the limit of ${max} characters.`
    : undefined;
