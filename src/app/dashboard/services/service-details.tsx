"use client";

import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import { describeReminderTimes } from "@/lib/describe-reminders";
import { expiryNote } from "@/lib/expiry-note";
import { formatDate } from "@/lib/format-date";
import { formatRupees } from "@/lib/rupees";
import { serviceStatus } from "@/lib/service-status";
import type { ServiceRow } from "./services-table";

/** For details that reminders can't be sent without, so that they stand out. */
const NOT_SET = (
  <Box component="span" sx={{ color: "warning.main", fontWeight: 600 }}>
    Not set
  </Box>
);

/** For example "15 days, 7 days and 1 day". */
const listDays = (days: number[]) =>
  new Intl.ListFormat("en-GB").format(
    days.toSorted((a, b) => b - a).map((day) => `${day} ${day === 1 ? "day" : "days"}`),
  );

/** Everything saved for a service, to read without opening its edit page. Details that were left empty are not listed. */
export function ServiceDetails({
  service,
  open,
  href,
  onClose,
}: {
  service: ServiceRow;
  open: boolean;
  /** The service's own page. */
  href: string;
  onClose: () => void;
}) {
  const { daysBefore, recipients } = service;
  const details: [label: string, value: React.ReactNode][] = [
    ["Status", serviceStatus(service)],
    ["Type", service.itemType],
    ["Provider", service.provider],
    ["Expires", `${service.expiryText} (${expiryNote(service.daysLeft).text})`],
    ["Issued", service.issueDate && formatDate(service.issueDate)],
    ["Reminder emails", recipients.length > 0 ? recipients.join(", ") : NOT_SET],
    ["Person in charge", service.responsibleEmail],
    [
      "Early reminders",
      daysBefore.length > 0 ? `${listDays(daysBefore)} before expiry` : NOT_SET,
    ],
    ["Extra reminder", service.oneTimeReminderDate && formatDate(service.oneTimeReminderDate)],
    ["Reminder times", describeReminderTimes(service)],
    ["Renewal cost", service.renewalCost === null ? null : formatRupees(service.renewalCost)],
    [
      "Renewal page",
      service.renewalUrl && (
        <a href={service.renewalUrl} target="_blank" rel="noopener noreferrer">
          {service.renewalUrl}
        </a>
      ),
    ],
    ["Notes", service.notes],
    ["Created", service.createdText],
  ];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="service-details">
      <DialogTitle id="service-details" sx={{ paddingRight: 7, fontWeight: 600, overflowWrap: "anywhere" }}>
        {service.name}
      </DialogTitle>
      <IconButton aria-label="Close" onClick={onClose} sx={{ position: "absolute", right: 12, top: 12 }}>
        <CloseIcon />
      </IconButton>
      <DialogContent dividers>
        <Box
          component="dl"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "160px 1fr" },
            columnGap: 2,
            rowGap: { xs: 0.25, sm: 1.5 },
            margin: 0,
            fontSize: 15,
            "& dt": { color: "text.secondary" },
            "& dd": {
              margin: 0,
              marginBottom: { xs: 1.5, sm: 0 },
              overflowWrap: "anywhere",
              whiteSpace: "pre-line",
            },
          }}
        >
          {details.map(
            ([label, value]) =>
              value && (
                <Box key={label} sx={{ display: "contents" }}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </Box>
              ),
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ padding: 2 }}>
        <Button onClick={onClose}>Close</Button>
        <Button href={href} variant="contained">
          Edit
        </Button>
      </DialogActions>
    </Dialog>
  );
}
