import Link from "next/link";

export default function ServiceNotFound() {
  return (
    <div className="message">
      <h1>Service not found</h1>
      <p>It may have been removed, or the link may be wrong.</p>
      <Link href="/dashboard/services" className="button">See all services</Link>
    </div>
  );
}
