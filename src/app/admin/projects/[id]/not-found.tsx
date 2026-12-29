import Link from "next/link";

export default function ProjectNotFound() {
  return (
    <div className="message">
      <h1>Project not found</h1>
      <p>It may have been removed, or the link may be wrong.</p>
      <Link href="/admin/projects" className="button">See all projects</Link>
    </div>
  );
}
