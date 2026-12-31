"use client";

import DashboardIcon from "@mui/icons-material/DashboardOutlined";
import FolderIcon from "@mui/icons-material/FolderOutlined";
import NotificationsIcon from "@mui/icons-material/NotificationsOutlined";
import PeopleIcon from "@mui/icons-material/PeopleOutlined";
import ServicesIcon from "@mui/icons-material/DnsOutlined";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./side-nav.module.css";

/** `exact` is for a link whose address is also the start of the other links' addresses. */
type NavLink = { href: string; label: string; Icon: typeof FolderIcon; exact?: boolean };

const ADMIN_LINKS: NavLink[] = [
  { href: "/admin", label: "Dashboard", Icon: DashboardIcon, exact: true },
  { href: "/admin/projects", label: "Projects", Icon: FolderIcon },
  { href: "/admin/users", label: "Users", Icon: PeopleIcon },
  { href: "/admin/reminders", label: "Reminders", Icon: NotificationsIcon },
  { href: "/admin/settings", label: "Settings", Icon: SettingsIcon },
];

const PROJECT_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Dashboard", Icon: DashboardIcon, exact: true },
  { href: "/dashboard/services", label: "Services", Icon: ServicesIcon },
  { href: "/dashboard/reminders", label: "Reminders", Icon: NotificationsIcon },
  { href: "/dashboard/settings", label: "Settings", Icon: SettingsIcon },
];

export function AdminNav() {
  return <SideNav label="Admin" links={ADMIN_LINKS} />;
}

export function ProjectNav() {
  return <SideNav label="Project" links={PROJECT_LINKS} />;
}

function SideNav({ label: navLabel, links }: { label: string; links: NavLink[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label={navLabel} className={styles.nav}>
      <ul>
        {links.map(({ href, label, Icon, exact }) => {
          // Stays highlighted on the pages below it, such as editing a project.
          const inside = !exact && pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname === href ? "page" : inside ? "true" : undefined}
              >
                <Icon fontSize="small" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
