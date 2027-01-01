import AddIcon from "@mui/icons-material/AddCircleOutlined";
import FailedIcon from "@mui/icons-material/ErrorOutlined";
import RenewIcon from "@mui/icons-material/EventRepeatOutlined";
import SentIcon from "@mui/icons-material/MarkEmailReadOutlined";
import Link from "next/link";
import type { Activity } from "@/lib/api";
import { expiryNote, SOON_DAYS } from "@/lib/expiry-note";
import { daysUntil, formatDate, formatDateTime, monthsFromNow } from "@/lib/format-date";
import styles from "./overview.module.css";
import { ShowMoreList } from "./show-more-list";

/** The coloured top of a dashboard. `children` is an action, such as a link. */
export function Banner({
  welcome,
  title,
  badge,
  expired,
  expiringSoon,
  total,
  children,
}: {
  welcome: string;
  title: string;
  badge?: React.ReactNode;
  expired: number;
  expiringSoon: number;
  total: number;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.banner}>
      <div className={styles.radar} aria-hidden="true" />
      {badge}
      <div className={styles.bannerText}>
        <p>{welcome}</p>
        <h1>{title}</h1>
        <p>{describeStatus(expired, expiringSoon, total)}</p>
      </div>
      {children}
    </section>
  );
}

function describeStatus(expired: number, expiringSoon: number, total: number) {
  if (total === 0) return "No services are being tracked yet.";
  const services = (count: number) => `${count} ${count === 1 ? "service" : "services"}`;
  const soon = `${expiringSoon === 1 ? "expires" : "expire"} within ${SOON_DAYS} days`;
  const gone = `${services(expired)} ${expired === 1 ? "has" : "have"} expired`;
  if (expired && expiringSoon) return `${gone} and ${expiringSoon} more ${soon}.`;
  if (expired) return `${gone}.`;
  if (expiringSoon) return `${services(expiringSoon)} ${soon}.`;
  return `All clear. Nothing expires within ${SOON_DAYS} days.`;
}

type Tile = {
  label: string;
  value: number;
  Icon: typeof AddIcon;
  tone: "primary" | "error" | "warning" | "neutral";
  /** Where the counted things are listed. */
  href?: string;
};

export function Tiles({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className={`${styles.tiles} ${tiles.length === 6 ? styles.six : ""}`}>
      {tiles.map(({ label, value, Icon, tone, href }) => {
        const content = (
          <>
            <span className={`${styles.icon} ${styles[tone]}`}>
              <Icon />
            </span>
            <span>
              <strong>{value}</strong> <span className={styles.label}>{label}</span>
            </span>
          </>
        );
        return (
          <li key={label}>
            {href ? <Link href={href} className={styles.tile}>{content}</Link> : <div className={styles.tile}>{content}</div>}
          </li>
        );
      })}
    </ul>
  );
}

const CHART_MONTHS = 6;

/** How many active services expire in each of the next months. `counts` is by month, such as "2027-03". */
export function ExpiryChart({ counts }: { counts: Map<string, number> }) {
  const months = monthsFromNow(CHART_MONTHS).map((month) => ({ ...month, count: counts.get(month.key) ?? 0 }));
  const most = Math.max(...months.map(({ count }) => count));
  if (most === 0) return <p className={styles.none}>No active service expires in the next {CHART_MONTHS} months.</p>;
  return (
    <ul className={styles.chart}>
      {months.map(({ key, label, count }) => (
        <li key={key}>
          <span className={styles.plot}>
            <span className={styles.value}>{count}</span>
            <span className={styles.bar} style={{ height: `${(count / most) * 120}px` }} />
          </span>
          <span className={styles.month}>{label}</span>
        </li>
      ))}
    </ul>
  );
}

/** `aside` is shown opposite the title, such as a link. */
export function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={styles.card}>
      <div className={styles.cardHeading}>
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Services that have expired or soon will. `detail` is shown below the name. */
export function ExpiryList({
  services,
}: {
  services: { id: string; name: string; href: string; detail: string; expiryDate: string }[];
}) {
  return (
    <ul className={styles.list}>
      {services.map(({ id, name, href, detail, expiryDate }) => {
        const daysLeft = daysUntil(expiryDate);
        return (
          <li key={id} className={styles.expiry}>
            <div>
              <Link href={href}>{name}</Link>
              <p>{detail}</p>
            </div>
            <div className={styles.when}>
              <span className={`${styles.pill} ${daysLeft < 0 ? styles.error : styles.warning}`}>
                {expiryNote(daysLeft).text}
              </span>
              <p>
                <time dateTime={expiryDate}>{formatDate(expiryDate)}</time>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function describeActivity({ type, newExpiryDate, recipients }: Activity) {
  const to = recipients ? ` to ${new Intl.ListFormat("en-GB").format(recipients)}` : "";
  switch (type) {
    case "added":
      return { text: "Service added", Icon: AddIcon, tone: "primary" } as const;
    case "expiry_changed":
      return { text: `Expiry date changed to ${formatDate(newExpiryDate!)}`, Icon: RenewIcon, tone: "primary" } as const;
    case "reminder_sent":
      return { text: `Reminder sent${to}`, Icon: SentIcon, tone: "primary" } as const;
    case "reminder_failed":
      return { text: `Reminder could not be sent${to}`, Icon: FailedIcon, tone: "error" } as const;
  }
}

/** Shows the latest one, and the others on request. `projectName` is only given where the list covers more than one project. */
export function ActivityList({ activity }: { activity: (Activity & { href: string; projectName?: string })[] }) {
  if (activity.length === 0) {
    return <p className={styles.none}>New services, date changes and reminders will show here.</p>;
  }
  const items = activity.map((item) => {
    const { text, Icon, tone } = describeActivity(item);
    return (
      <li key={`${item.type} ${item.recordId} ${item.at}`} className={styles.event}>
        <span className={`${styles.icon} ${styles.small} ${styles[tone]}`}>
          <Icon fontSize="small" />
        </span>
        <div>
          <Link href={item.href}>{item.recordName}</Link>
          <p className={styles.what}>{text}</p>
          <p>
            {item.projectName && `${item.projectName}, `}
            <time dateTime={item.at}>{formatDateTime(item.at)}</time>
          </p>
        </div>
      </li>
    );
  });
  return <ShowMoreList first={items[0]} rest={items.slice(1)} restCount={items.length - 1} />;
}
