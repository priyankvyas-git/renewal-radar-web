"use client";

import { createTheme, ThemeProvider as MuiThemeProvider } from "@mui/material/styles";
import type {} from "@mui/x-date-pickers/themeAugmentation";
import Link from "next/link";

/** Matches the colours in globals.css, which MUI can't read because it calculates shades from them. */
const theme = createTheme({
  palette: {
    primary: { main: "#0f6b4f", dark: "#0b5540", contrastText: "#fff" },
    error: { main: "#96261b" },
    warning: { main: "#8a4b00" },
    text: { primary: "#13261f", secondary: "#50645b" },
    divider: "#d5e0db",
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "inherit",
    button: { fontSize: 16, fontWeight: 600, textTransform: "none" },
  },
  components: {
    // Makes any MUI button with an href navigate like a Next.js link.
    MuiButtonBase: { defaultProps: { LinkComponent: Link } },
    MuiFormHelperText: { styleOverrides: { root: { fontSize: 14 } } },
    // Dropdowns and calendars look like the cards on the page.
    MuiAutocomplete: {
      styleOverrides: {
        paper: { marginTop: 6, border: "1px solid #d5e0db", boxShadow: "0 12px 32px rgb(19 38 31 / 0.14)" },
        listbox: { padding: 6 },
        option: { minHeight: 44, borderRadius: 6 },
      },
    },
    MuiPickerPopper: {
      styleOverrides: {
        paper: { marginTop: 6, border: "1px solid #d5e0db", boxShadow: "0 12px 32px rgb(19 38 31 / 0.14)" },
      },
    },
    MuiPickerDay: { styleOverrides: { root: { borderRadius: 8, fontSize: 14 } } },
    MuiButton: { defaultProps: { disableElevation: true } },
  },
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return <MuiThemeProvider theme={theme}>{children}</MuiThemeProvider>;
}
