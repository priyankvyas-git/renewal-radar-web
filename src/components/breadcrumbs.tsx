import HomeIcon from "@mui/icons-material/HomeOutlined";
import NextIcon from "@mui/icons-material/NavigateNext";
import Link from "next/link";
import styles from "./breadcrumbs.module.css";

type Crumb = { href: string; label: string };

/** Where a page is, starting from the dashboard. `current` is the page itself, so it isn't a link. */
export function Breadcrumbs({
  home,
  parent,
  current,
}: {
  home: "/dashboard" | "/admin";
  /** The page above this one, or several, starting from the top. */
  parent: Crumb | Crumb[];
  current: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
      <ol>
        <li>
          <Link href={home}>
            <HomeIcon fontSize="small" />
            Dashboard
          </Link>
        </li>
        {[parent].flat().map(({ href, label }) => (
          <li key={href}>
            <NextIcon fontSize="small" />
            <Link href={href}>{label}</Link>
          </li>
        ))}
        <li className={styles.current}>
          <NextIcon fontSize="small" />
          <span aria-current="page" title={current}>{current}</span>
        </li>
      </ol>
    </nav>
  );
}
