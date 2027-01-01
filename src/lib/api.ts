import "server-only";

/** Falls back to the local API in development only, so a missing setting is obvious in production. */
function apiUrl() {
  if (process.env.API_URL) return process.env.API_URL;
  if (process.env.NODE_ENV === "production")
    throw new Error("API_URL is not set");
  return "http://localhost:3001/api";
}

export type Account = {
  id: string;
  name: string;
  email: string;
  role: "project_user" | "superadmin";
  project: { id: string; name: string } | null;
};

export type Project = {
  id: string;
  name: string;
  createdAt: string;
  users: { id: string; name: string; email: string }[];
  reminderSettings: ReminderSettings;
};

/** Something that expires. Dates are plain calendar dates, such as "2027-03-31". */
export type ServiceRecord = ReminderSettings & {
  id: string;
  name: string;
  itemType: string;
  expiryDate: string;
  notes: string | null;
  provider: string | null;
  issueDate: string | null;
  /** The person in charge, who is one of the recipients. */
  responsibleEmail: string | null;
  /** The expected cost in rupees. */
  renewalCost: number | null;
  /** Always http or https. */
  renewalUrl: string | null;
  /** Who receives the reminders. Empty for services added before this was asked for. */
  recipients: string[];
  /** When its reminders are sent, largest first. One is also always sent on the expiry day itself. */
  daysBefore: number[];
  /** An extra reminder, sent once on this date. */
  oneTimeReminderDate: string | null;
  /** An inactive service sends no reminders. */
  isActive: boolean;
  /** When the service was added, as a full timestamp. */
  createdAt: string;
};

/** Each service has its own. A project also has these, which are what its new services start with. */
export type ReminderSettings = {
  remindAfterExpiry: boolean;
  /** India time, such as "09:30". The expiry-day reminder is always sent at 00:00 instead. */
  reminderTime: string;
};

export type ServiceRecordDetail = ServiceRecord & {
  lastManualReminderAt: string | null;
  history: {
    id: string;
    previousExpiryDate: string;
    newExpiryDate: string;
    changedAt: string;
    /** In rupees. This and the invoice number are only known for "Mark as renewed". */
    amountPaid: number | null;
    invoiceNumber: string | null;
  }[];
};

/** Something that happened to a service. */
export type Activity = {
  type: "added" | "expiry_changed" | "reminder_sent" | "reminder_failed";
  recordId: string;
  recordName: string;
  at: string;
  /** Only for "expiry_changed". */
  newExpiryDate: string | null;
  /** Null for a reminder sent with "Send reminder now", whose recipients are not kept. */
  recipients: string[] | null;
};

/** Totals and the latest updates across every project, for the superadmin. */
export type AdminOverview = {
  projects: number;
  users: number;
  records: number;
  /** Inactive services are not counted as expired or expiring. */
  expired: number;
  expiringSoon: number;
  failedReminders: number;
  /** Active services expiring from today, by month such as "2027-03". Empty months are left out. */
  expiryMonths: { month: string; count: number }[];
  /** Expired and expiring services, soonest first. Only the first few. */
  attention: {
    id: string;
    name: string;
    itemType: string;
    expiryDate: string;
    projectId: string;
    projectName: string;
  }[];
  activity: (Activity & { projectId: string; projectName: string })[];
};

export type AuthResult = { token: string; expiresAt: string; user: Account };

/** Shown when the API gives no response at all. */
export const UNREACHABLE =
  "We can't reach the server right now. Please try again shortly.";

/** An error response from the API, with messages that are safe to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
  ) {
    super(messages.join(" "));
  }
}

export async function api<T>(
  path: string,
  {
    method = "GET",
    body,
    token,
  }: { method?: string; body?: object; token?: string } = {},
): Promise<T> {
  const response = await fetch(`${apiUrl()}${path}`, {
    method,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    // The API uses 503 for email problems, with a message meant for the user.
    const isUserError =
      (response.status < 500 || response.status === 503) && error?.message;
    throw new ApiError(
      response.status,
      isUserError
        ? [error.message].flat()
        : ["Something went wrong. Please try again."],
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
