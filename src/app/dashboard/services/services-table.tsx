"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import { useState } from "react";
import type { ServiceRecord } from "@/lib/api";
import { expiryNote } from "@/lib/expiry-note";

/** Dates are prepared on the server, so that the browser can't show them differently. */
export type ServiceRow = ServiceRecord & {
  expiryText: string;
  createdText: string;
  daysLeft: number;
};

const PAGE_SIZES = [10, 25, 50];

// With the Action column's 16%, the widths add up to 100%.
const COLUMNS = [
  { key: "name", label: "Service", width: "22%" },
  { key: "itemType", label: "Type", width: "12%" },
  { key: "expiryDate", label: "Expires", width: "27%" },
  { key: "createdAt", label: "Created", width: "12%" },
  { key: "status", label: "Status", width: "11%" },
] as const;

type SortKey = (typeof COLUMNS)[number]["key"];
type Sort = { key: SortKey; direction: "asc" | "desc" };

const sortValue = (service: ServiceRow, key: SortKey) =>
  key === "status" ? (service.isActive ? "Active" : "Inactive") : service[key];

function sortServices(services: ServiceRow[], { key, direction }: Sort) {
  const sign = direction === "asc" ? 1 : -1;
  return services.toSorted(
    (a, b) =>
      sign *
      sortValue(a, key).localeCompare(sortValue(b, key), "en", {
        numeric: true,
      }),
  );
}

function Note({
  children,
  missing,
}: {
  children: React.ReactNode;
  missing?: boolean;
}) {
  return (
    <Box
      sx={{
        color: missing ? "error.main" : "text.secondary",
        fontWeight: 400,
        whiteSpace: "pre-line",
      }}
    >
      {children}
    </Box>
  );
}

/** Lists the services in the order given until the user sorts by a column. */
export function ServicesTable({
  services,
  basePath,
  showReminders = false,
}: {
  services: ServiceRow[];
  /** Where each service's own page is, such as "/dashboard/services". */
  basePath: string;
  /** Adds a link to the reminder settings, for where each service has a "reminders" page below its own. */
  showReminders?: boolean;
}) {
  const [sort, setSort] = useState<Sort | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);

  const sorted = sort ? sortServices(services, sort) : services;
  // The list can get shorter while a later page is open.
  const currentPage = Math.min(
    page,
    Math.max(0, Math.ceil(services.length / pageSize) - 1),
  );
  const visible = sorted.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize,
  );

  const sortBy = (key: SortKey) => {
    setSort({
      key,
      direction: sort?.key === key && sort.direction === "asc" ? "desc" : "asc",
    });
    setPage(0);
  };

  return (
    <Paper variant="outlined" sx={{ borderRadius: "12px", overflow: "hidden" }}>
      <TableContainer>
        <Table
          aria-label="Services"
          sx={{
            // Fixed columns, so a very long name wraps instead of squeezing the others.
            tableLayout: "fixed",
            "& th, & td": {
              fontSize: 15,
              verticalAlign: "top",
              overflowWrap: "anywhere",
            },
            // Scrolls sideways on a narrower screen, so an expiry date and its note fit on one line.
            "@media (min-width: 641px)": { minWidth: 1080 },
            // Stacks each row into a card, because the columns don't fit on a phone.
            "@media (max-width: 640px)": {
              "& thead": { display: "none" },
              "&, & tbody, & tr, & th, & td": { display: "block" },
              "& tr": {
                padding: "16px 20px",
                borderBottom: 1,
                borderColor: "divider",
              },
              "& th, & td": { padding: "3px 0", border: 0 },
            },
          }}
        >
          <TableHead>
            <TableRow>
              {COLUMNS.map(({ key, label, width }) => {
                const active = sort?.key === key;
                return (
                  <TableCell
                    key={key}
                    sortDirection={active && sort.direction}
                    sx={{
                      width,
                      fontWeight: 600,
                    }}
                  >
                    <TableSortLabel
                      active={active}
                      direction={active ? sort.direction : "asc"}
                      onClick={() => sortBy(key)}
                    >
                      {label}
                    </TableSortLabel>
                  </TableCell>
                );
              })}
              <TableCell sx={{ width: "16%", fontWeight: 600 }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((service) => {
              const { text, ...tone } = expiryNote(service.daysLeft);
              return (
                <TableRow key={service.id} hover>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ fontWeight: 600 }}
                  >
                    {service.name}
                    {!service.isActive ? (
                      <Note>Reminders are off</Note>
                    ) : service.recipients.length > 0 ? (
                      <Note>Reminds {service.recipients.join(", ")}</Note>
                    ) : (
                      <Note missing>No reminder email</Note>
                    )}
                    {service.isActive && service.daysBefore.length === 0 && (
                      <Note missing>No reminder days before expiry</Note>
                    )}
                    {service.notes && <Note>{service.notes}</Note>}
                  </TableCell>
                  <TableCell>
                    {service.itemType}
                    {service.provider && <Note>{service.provider}</Note>}
                  </TableCell>
                  <TableCell>
                    <time dateTime={service.expiryDate}>
                      {service.expiryText}
                    </time>{" "}
                    <Box
                      component="span"
                      sx={{ ...tone, display: "inline-block" }}
                    >
                      ({text})
                    </Box>
                  </TableCell>
                  <TableCell>
                    {/* The column headings are hidden on a phone. */}
                    <Box
                      component="span"
                      sx={{ "@media (min-width: 641px)": { display: "none" } }}
                    >
                      Created{" "}
                    </Box>
                    <time dateTime={service.createdAt}>
                      {service.createdText}
                    </time>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={service.isActive ? "Active" : "Inactive"}
                      color={service.isActive ? "primary" : "default"}
                      variant={service.isActive ? "filled" : "outlined"}
                    />
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      href={`${basePath}/${service.id}`}
                      aria-label={`Edit ${service.name}`}
                      sx={{
                        minWidth: 0,
                        marginLeft: "-5px",
                        marginTop: "-4px",
                        fontSize: 15,
                      }}
                    >
                      Edit
                    </Button>
                    {showReminders && (
                      <Button
                        size="small"
                        href={`${basePath}/${service.id}/reminders`}
                        aria-label={`Reminder settings for ${service.name}`}
                        sx={{ minWidth: 0, marginTop: "-4px", fontSize: 15 }}
                      >
                        Reminder
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {services.length > PAGE_SIZES[0] && (
        <TablePagination
          component="div"
          count={services.length}
          page={currentPage}
          rowsPerPage={pageSize}
          rowsPerPageOptions={PAGE_SIZES}
          labelRowsPerPage="Services per page"
          onPageChange={(_event, next) => setPage(next)}
          onRowsPerPageChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(0);
          }}
        />
      )}
    </Paper>
  );
}
