"use client";

import ViewIcon from "@mui/icons-material/VisibilityOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Tooltip from "@mui/material/Tooltip";
import { useState } from "react";
import type { ServiceRecord } from "@/lib/api";
import { expiryNote } from "@/lib/expiry-note";
import { serviceStatus } from "@/lib/service-status";
import { ServiceDetails } from "./service-details";

/** Dates are prepared on the server, so that the browser can't show them differently. */
export type ServiceRow = ServiceRecord & {
  expiryText: string;
  createdText: string;
  daysLeft: number;
  /** Only given where the list covers more than one project. */
  projectName?: string;
  /** The service's own page, if it is not below the table's `basePath`. */
  href?: string;
};

const PAGE_SIZES = [10, 25, 50];

// With the Action column's 20%, the widths add up to 100%.
const COLUMNS = [
  { key: "name", label: "Service", width: "19%" },
  { key: "recipients", label: "Reminder emails", width: "23%" },
  { key: "itemType", label: "Type", width: "13%" },
  { key: "expiryDate", label: "Expires", width: "15%" },
  { key: "status", label: "Status", width: "10%" },
] as const;

// Used where the list covers more than one project. These add up to 100% with the Action column too.
const PROJECT_COLUMNS = [
  { key: "name", label: "Service", width: "15%" },
  { key: "projectName", label: "Project", width: "12%" },
  { key: "recipients", label: "Reminder emails", width: "20%" },
  { key: "itemType", label: "Type", width: "11%" },
  { key: "expiryDate", label: "Expires", width: "13%" },
  { key: "status", label: "Status", width: "9%" },
] as const;

/** The most emails to list in a row. The rest are in the service's details. */
const EMAIL_LIMIT = 2;

type SortKey = (typeof PROJECT_COLUMNS)[number]["key"];
type Sort = { key: SortKey; direction: "asc" | "desc" };

const sortValue = (service: ServiceRow, key: SortKey) =>
  key === "status"
    ? serviceStatus(service)
    : key === "recipients"
      ? service.recipients.join(" ")
      : (service[key] ?? "");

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
      }}
    >
      {children}
    </Box>
  );
}

/** One email per line. */
function Recipients({ service: { isActive, recipients } }: { service: ServiceRow }) {
  if (recipients.length === 0) return isActive ? <Note missing>No reminder email</Note> : <Note>None</Note>;
  const more = recipients.length - EMAIL_LIMIT;
  return (
    <>
      {recipients.slice(0, EMAIL_LIMIT).map((email) => (
        <div key={email}>{email}</div>
      ))}
      {more > 0 && <Note>and {more} more</Note>}
    </>
  );
}

/** Lists the services in the order given until the user sorts by a column. */
export function ServicesTable({
  services,
  basePath,
}: {
  services: ServiceRow[];
  /** Where each service's own page is, such as "/dashboard/services". Its "reminders" page is below that. */
  basePath: string;
}) {
  const showProject = services.some((service) => service.projectName);
  const columns = showProject ? PROJECT_COLUMNS : COLUMNS;
  const pageOf = (service: ServiceRow) => service.href ?? `${basePath}/${service.id}`;
  const [sort, setSort] = useState<Sort | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  // Kept while the details close, so that they don't go blank as they fade out.
  const [viewed, setViewed] = useState<ServiceRow | null>(null);
  const [viewing, setViewing] = useState(false);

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
            // Scrolls sideways on a narrower screen, so that the columns keep a readable width.
            "@media (min-width: 641px)": { minWidth: showProject ? 1240 : 1080 },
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
              {columns.map(({ key, label, width }) => {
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
              <TableCell sx={{ width: "20%", fontWeight: 600 }}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.map((service) => {
              const { text, ...tone } = expiryNote(service.daysLeft);
              const status = serviceStatus(service);
              return (
                <TableRow key={service.id} hover>
                  <TableCell
                    component="th"
                    scope="row"
                    sx={{ fontWeight: 600 }}
                  >
                    {service.name}
                    {!service.isActive && <Note>Reminders are off</Note>}
                  </TableCell>
                  {showProject && <TableCell>{service.projectName}</TableCell>}
                  <TableCell>
                    <Recipients service={service} />
                  </TableCell>
                  <TableCell>
                    {service.itemType}
                    {service.provider && <Note>{service.provider}</Note>}
                  </TableCell>
                  <TableCell>
                    <time dateTime={service.expiryDate}>
                      {service.expiryText}
                    </time>
                    <Box sx={tone}>{text}</Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={status}
                      color={status === "Active" ? "primary" : status === "Draft" ? "warning" : "default"}
                      variant={status === "Active" ? "filled" : "outlined"}
                    />
                  </TableCell>
                  <TableCell>
                    <Tooltip title="View details">
                      <IconButton
                        size="small"
                        color="primary"
                        aria-label={`View ${service.name}`}
                        aria-haspopup="dialog"
                        onClick={() => {
                          setViewed(service);
                          setViewing(true);
                        }}
                        sx={{ marginLeft: "-5px", marginTop: "-4px" }}
                      >
                        <ViewIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Button
                      size="small"
                      href={pageOf(service)}
                      aria-label={`Edit ${service.name}`}
                      sx={{
                        minWidth: 0,
                        marginTop: "-4px",
                        fontSize: 15,
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="small"
                      href={`${pageOf(service)}/reminders`}
                      aria-label={`Reminder settings for ${service.name}`}
                      sx={{ minWidth: 0, marginTop: "-4px", fontSize: 15 }}
                    >
                      Reminder
                    </Button>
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
      {viewed && (
        <ServiceDetails
          service={viewed}
          open={viewing}
          href={pageOf(viewed)}
          onClose={() => setViewing(false)}
        />
      )}
    </Paper>
  );
}
