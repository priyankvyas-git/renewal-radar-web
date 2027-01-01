"use client";

import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { useActionState, useState } from "react";
import type { FormState } from "@/components/form";
import styles from "./status-switch.module.css";

/** Turns a service on or off. While it is off, no reminders are sent for it, which a pop-up points out. */
export function StatusSwitch({
  name,
  isActive,
  label,
  toggle,
}: {
  name: string;
  isActive: boolean;
  /** The status shown beside the switch, such as "Draft". */
  label: string;
  /** Saves the opposite of `isActive`. */
  toggle: () => Promise<FormState>;
}) {
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (): Promise<FormState> => {
      const result = await toggle();
      // Only a notice: the service is already inactive by now.
      if (isActive && result.saved) setNoticeOpen(true);
      return result;
    },
    { errors: [], values: {} },
  );
  const closeNotice = () => setNoticeOpen(false);

  return (
    <>
      <form action={formAction}>
        <button
          type="submit"
          role="switch"
          aria-checked={isActive}
          aria-label={`Reminders for ${name}`}
          className={styles.switch}
          disabled={pending}
        >
          <span className={styles.track} aria-hidden="true" />
          {label}
        </button>
        <div role="alert" className={styles.error}>
          {state.errors.join(" ")}
        </div>
      </form>
      <Dialog
        open={noticeOpen}
        onClose={closeNotice}
        fullWidth
        maxWidth="xs"
        aria-labelledby="inactive-notice"
        aria-describedby="inactive-notice-text"
      >
        <DialogTitle id="inactive-notice" sx={{ fontWeight: 600 }}>
          Service is now inactive
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="inactive-notice-text" sx={{ overflowWrap: "anywhere" }}>
            No reminders will be sent for {name} until you turn it on again. Missed reminders are not sent later.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button onClick={closeNotice} variant="contained" autoFocus>
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
