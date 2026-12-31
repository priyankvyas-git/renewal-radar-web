import type { Metadata } from "next";
import { Form } from "@/components/form";
import { formatDate } from "@/lib/format-date";
import { getProject } from "@/lib/get-project";
import { requireSuperadmin } from "@/lib/session";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { updateProject, updateProjectUser } from "../actions";

export const metadata: Metadata = { title: "Edit project | Renewal Radar" };

export default async function EditProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireSuperadmin();
  const project = await getProject((await params).id);

  return (
    <>
      <Breadcrumbs home="/admin" parent={{ href: "/admin/projects", label: "Projects" }} current={project.name} />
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
