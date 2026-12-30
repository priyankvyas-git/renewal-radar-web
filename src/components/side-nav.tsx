"use client";

import FolderIcon from "@mui/icons-material/FolderOutlined";
import NotificationsIcon from "@mui/icons-material/NotificationsOutlined";
import PeopleIcon from "@mui/icons-material/PeopleOutlined";
import ServicesIcon from "@mui/icons-material/DnsOutlined";
import SettingsIcon from "@mui/icons-material/SettingsOutlined";
import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./side-nav.module.css";

/** `section` is where the pages below a link are, when that isn't under its own address. */
type NavLink = { href: string; label: string; Icon: typeof FolderIcon; section?: string };

const ADMIN_LINKS: NavLink[] = [
  { href: "/admin/projects", label: "Projects", Icon: FolderIcon },
  { href: "/admin/users", label: "Users", Icon: PeopleIcon },
  { href: "/admin/reminders", label: "Reminders", Icon: NotificationsIcon },
  { href: "/admin/settings", label: "Settings", Icon: SettingsIcon },
];

const PROJECT_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Services", Icon: ServicesIcon, section: "/dashboard/services" },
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
        {links.map(({ href, label, Icon, section = href }) => {
          // Stays highlighted on the pages below it, such as editing a project.
          const inside = pathname.startsWith(`${section}/`);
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
