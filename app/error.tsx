"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary triggered:", error);
  }, [error]);

  return (
    <main className="site flex min-h-[100dvh] items-center justify-center px-6 py-16">
      <div className="w-full max-w-md text-center">
        <h1 className="text-[30px] font-semibold tracking-[-0.02em]">Something went wrong on our side</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--color-tx-soft)]">
          The page didn&apos;t load properly. Trying again usually fixes it. If it keeps happening, message us on WhatsApp and we&apos;ll
          look into it.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => reset()} className="p-btn p-btn-primary">
            Try again
          </button>
          <Link href="/" className="p-btn p-btn-quiet">
            Go to the home page
          </Link>
        </div>
      </div>
    </main>
  );
}
