import type { Metadata } from "next";
import Link from "next/link";
import { api, type Project } from "@/lib/api";
import { getSessionToken, requireSuperadmin } from "@/lib/session";
import { formatDate } from "@/lib/format-date";
import styles from "@/components/page.module.css";

export const metadata: Metadata = { title: "Projects | Renewal Radar" };

export default async function ProjectsPage() {
  await requireSuperadmin();
  const projects = await api<Project[]>("/projects", { token: await getSessionToken() });

  return (
    <>
      <div className={styles.heading}>
        <div>
          <h1>Projects</h1>
          <p>{projects.length === 1 ? "1 project" : `${projects.length} projects`}, newest first.</p>
        </div>
        <Link href="/admin/projects/new" className="button">Create project</Link>
      </div>
      <div className={styles.panel}>
        {projects.length === 0 ? (
          <div className={styles.empty}>
            <h2>No projects yet</h2>
            <p>A project appears here when you create one or someone signs up.</p>
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Account</th>
                <th scope="col">Created</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id}>
                  <th scope="row">{project.name}</th>
                  <td>
                    {project.users.map((user) => (
                      <div key={user.id}>
                        {user.name}
                        <span className={styles.email}>{user.email}</span>
                      </div>
                    ))}
                  </td>
                  <td className={styles.nowrap}>
                    <time dateTime={project.createdAt}>{formatDate(project.createdAt)}</time>
                  </td>
                  <td>
                    {/* Always active for now, because the API has no project status yet. */}
                    <span className={`${styles.status} ${styles.active}`}>Active</span>
                  </td>
                  <td>
                    <Link href={`/admin/projects/${project.id}`} aria-label={`Edit ${project.name}`}>Edit</Link>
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
