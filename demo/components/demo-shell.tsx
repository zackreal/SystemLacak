"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { openDocument } from "@/lib/demo/runtime";
import { currentUser, resetDemo, useDemo } from "@/lib/demo/store";

const REPO = "https://github.com/zackreal/SystemLacak";

/** Pita demo di atas halaman, plus pengalihan tautan yang butuh server atau kontak asli. */
export function DemoShell({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const say = (msg: string) => {
      setToast(msg);
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 4000);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      const href = a?.getAttribute("href") ?? "";
      const doc = href.match(/^\/api\/client\/orders\/([^/]+)\/documents\/([^/]+)$/);
      if (doc) {
        e.preventDefault();
        if (!openDocument(decodeURIComponent(doc[1]), decodeURIComponent(doc[2]))) say("This document isn't available.");
      } else if (href.startsWith("https://wa.me/") || href.startsWith("mailto:")) {
        e.preventDefault();
        say("Contact links are switched off in this portfolio demo.");
      }
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <div className="bg-[#2f4580] px-4 py-2 text-center text-[13px] leading-snug text-white">
        <strong className="font-semibold">Portfolio demo.</strong> Sample data, saved only in your browser.{" "}
        <span className="whitespace-nowrap">
          <Link href="/login" className="underline underline-offset-2">Open the portals</Link>
          {" · "}
          <button type="button" className="underline underline-offset-2" onClick={() => { resetDemo(); setToast("Demo data is back to the start."); setTimeout(() => setToast(null), 3000); }}>
            Reset data
          </button>
          {" · "}
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Source code</a>
        </span>
      </div>
      {children}
      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-[80] w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-[#1d1b19] px-4 py-3 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}

/** Pengganti penjaga rute proxy.ts: hanya merender portal untuk peran yang sesuai. */
export function RoleGate({ role, children }: { role: "admin" | "owner" | "client"; children: React.ReactNode }) {
  const router = useRouter();
  const state = useDemo();
  const user = state ? currentUser() : null;
  const allowed = user?.role === role && !user.mustChangePassword;

  useEffect(() => {
    if (!state || allowed) return;
    router.replace(user?.mustChangePassword ? "/account/change-password" : "/login");
  }, [state, allowed, user?.mustChangePassword, router]);

  return allowed ? <>{children}</> : <div className="min-h-[100dvh]" aria-busy="true" />;
}
