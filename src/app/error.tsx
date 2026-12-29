"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="message">
      <h1>Something went wrong</h1>
      <p>We couldn’t load this page. Please try again shortly.</p>
      <button type="button" className="button" onClick={() => retry()}>Try again</button>
    </main>
  );
}
