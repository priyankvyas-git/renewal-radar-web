import type { Metadata } from "next";
import { Form } from "@/components/form";
import { PASSWORD_HINT } from "@/lib/password-rules";
import { requireSuperadmin } from "@/lib/session";
import { Breadcrumbs } from "@/components/breadcrumbs";
import styles from "@/components/page.module.css";
import { createProject } from "../actions";

export const metadata: Metadata = { title: "Create project | Renewal Radar" };

export default async function CreateProjectPage() {
  await requireSuperadmin();

  return (
    <>
      <Breadcrumbs
        home="/admin"
        parent={{ href: "/admin/projects", label: "Projects" }}
        current="Create project"
      />
      <h1>Create a project</h1>
      <p className={styles.intro}>
        This also creates the account that will log in to the project.
      </p>
      <section className={`${styles.panel} ${styles.edit}`}>
        <Form
          action={createProject}
          submitLabel="Create project"
          pendingLabel="Creating project…"
          fields={[
            {
              name: "projectName",
              label: "Project name",
              nameRule: "letterOrNumber",
              autoComplete: "off",
              minLength: 2,
              maxLength: 80,
            },
            {
              name: "name",
              label: "Account holder’s name",
              nameRule: "letter",
              autoComplete: "off",
              minLength: 2,
              maxLength: 80,
            },
            {
              name: "email",
              label: "Email",
              type: "email",
              autoComplete: "off",
              maxLength: 100,
            },
            {
              // Visible, because the superadmin has to pass it on.
              name: "password",
              label: "Password",
              autoComplete: "off",
              hint: `${PASSWORD_HINT} `,
              strongPassword: true,
              minLength: 8,
              maxLength: 64,
            },
          ]}
        />
      </section>
    </>
  );
}
