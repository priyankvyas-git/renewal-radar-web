import type { Metadata } from "next";
import Link from "next/link";
import styles from "@/components/page.module.css";
import { api, type Project } from "@/lib/api";
import { getSessionToken, requireSuperadmin } from "@/lib/session";

export const metadata: Metadata = { title: "Users | Renewal Radar" };

export default async function UsersPage() {
  await requireSuperadmin();
  const projects = await api<Project[]>("/projects", { token: await getSessionToken() });
  const users = projects
    .flatMap((project) => project.users.map((user) => ({ ...user, project })))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>Users</h1>
          <p>{users.length === 1 ? "1 person has" : `${users.length} people have`} an account.</p>
        </div>
      </div>
      <div className={styles.panel}>
        {users.length === 0 ? (
          <div className={styles.empty}>
            <h2>No users yet</h2>
            <p>A user appears here when you create a project or someone signs up.</p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Project</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <th scope="row">{user.name}</th>
                  <td>{user.email}</td>
                  <td>{user.project.name}</td>
                  <td>
                    <Link href={`/admin/projects/${user.project.id}`} aria-label={`Edit ${user.name}`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
