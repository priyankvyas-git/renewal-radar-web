import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Form } from "@/components/form";
import { api, ApiError, type Project } from "@/lib/api";
import { formatDate } from "@/lib/format-date";
import { getSessionToken, requireSuperadmin } from "@/lib/session";
import styles from "@/components/page.module.css";
import { updateProject, updateProjectUser } from "../actions";

export const metadata: Metadata = { title: "Edit project | Renewal Radar" };

async function getProject(id: string) {
  try {
    return await api<Project>(`/projects/${encodeURIComponent(id)}`, {
      token: await getSessionToken(),
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSuperadmin();
  const project = await getProject((await params).id);

  return (
    <>
      <Link href="/admin/projects" className={styles.back}>
        ← All projects
      </Link>
      <h1>{project.name}</h1>
      <p className={styles.intro}>
        Created {formatDate(project.createdAt)}. Project ID:{" "}
        <code>{project.id}</code>
      </p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <h2>Project details</h2>
        <Form
          action={updateProject.bind(null, project.id)}
          submitLabel="Save project"
          pendingLabel="Saving…"
          fields={[
            {
              name: "name",
              label: "Project name",
              autoComplete: "off",
              defaultValue: project.name,
              minLength: 2,
              maxLength: 120,
            },
          ]}
        />
      </section>
      {project.users.map((user) => (
        <section key={user.id} className={`${styles.panel} ${styles.edit}`}>
          <h2>Account: {user.name}</h2>
          <Form
            action={updateProjectUser.bind(null, project.id, user.id)}
            submitLabel="Save account"
            pendingLabel="Saving…"
            fields={[
              {
                name: "name",
                label: "Name",
                autoComplete: "off",
                defaultValue: user.name,
                minLength: 2,
                maxLength: 120,
              },
              {
                name: "email",
                label: "Email",
                type: "email",
                autoComplete: "off",
                defaultValue: user.email,
                hint: "This person logs in with this email.",
                maxLength: 254,
              },
            ]}
          />
        </section>
      ))}
    </>
  );
}
