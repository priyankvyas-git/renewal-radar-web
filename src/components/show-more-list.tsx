"use client";

import Button from "@mui/material/Button";
import { useState } from "react";
import styles from "./overview.module.css";

/** A list that starts with only `first`, and a button that shows and hides the `rest`. Both are list items. */
export function ShowMoreList({
  first,
  rest,
  restCount,
}: {
  first: React.ReactNode;
  rest: React.ReactNode;
  restCount: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className={styles.list}>
        {first}
        {open && rest}
      </ul>
      {restCount > 0 && (
        <Button size="small" aria-expanded={open} onClick={() => setOpen(!open)} sx={{ mt: 1.5 }}>
          {open ? "Show less" : `Show more (${restCount})`}
        </Button>
      )}
    </>
  );
}
