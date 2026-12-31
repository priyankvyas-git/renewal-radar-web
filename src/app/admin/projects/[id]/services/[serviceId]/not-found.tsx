import Link from "next/link";

export default function ProjectServiceNotFound() {
  return (
    <div className="message">
      <h1>Service not found</h1>
      <p>It may have been removed, or the link may be wrong.</p>
      <Link href="/admin/projects" className="button">See all projects</Link>
    </div>
  );
}
