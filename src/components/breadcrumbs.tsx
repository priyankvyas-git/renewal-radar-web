import HomeIcon from "@mui/icons-material/HomeOutlined";
import NextIcon from "@mui/icons-material/NavigateNext";
import Link from "next/link";
import styles from "./breadcrumbs.module.css";

/** Where a page is, starting from the dashboard. `current` is the page itself, so it isn't a link. */
export function Breadcrumbs({
  home,
  parent,
  current,
}: {
  home: "/dashboard" | "/admin";
  parent: { href: string; label: string };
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
        <li>
          <NextIcon fontSize="small" />
          <Link href={parent.href}>{parent.label}</Link>
        </li>
        <li className={styles.current}>
          <NextIcon fontSize="small" />
          <span aria-current="page" title={current}>{current}</span>
        </li>
      </ol>
    </nav>
  );
}
