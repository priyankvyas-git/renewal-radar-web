import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
        <circle cx="16" cy="16" r="16" fill="#0f6b4f" />
        <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <path d="M16 6.5a9.5 9.5 0 1 0 9.5 9.5" />
          <path d="M16 11.5a4.5 4.5 0 1 0 4.5 4.5" />
        </g>
        <circle cx="22.5" cy="9.5" r="3" fill="#f5b83d" />
      </svg>
      Renewal Radar
    </Link>
  );
}
