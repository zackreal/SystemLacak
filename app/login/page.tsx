"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, SpinnerGap, WarningCircle, CheckCircle } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { RouteMap } from "@/components/public/hero-section";

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("changed") === "1") {
      setInfoMsg("Your password has been changed. Sign in with the new one.");
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMsg("Enter your email and password.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
        // Explicit callbackUrl: otherwise NextAuth reuses the current URL, and a
        // leftover "?error=Unauthorized" makes every login look like a failure.
        callbackUrl: "/login",
      });

      if (res?.error) {
        setErrorMsg("That email and password don't match. Check them and try again.");
        setIsLoading(false);
        return;
      }

      // Check session role for routing
      const sessionRes = await fetch("/api/auth/session");
      const sessionData = await sessionRes.json();
      const role = sessionData?.user?.role;

      if (sessionData?.user?.mustChangePassword) {
        router.push("/account/change-password");
      } else if (role === "owner") {
        router.push("/owner");
      } else if (role === "admin") {
        router.push("/admin");
      } else {
        router.push("/client");
      }
    } catch {
      setErrorMsg("Couldn't reach the server. Check your connection and try again.");
      setIsLoading(false);
    }
  };

  const setDemoCredentials = (roleEmail: string) => {
    setEmail(roleEmail);
    setPassword("bumi12345");
    setErrorMsg("");
  };

  const reduce = useReducedMotion();

  const demoAccounts = [
    { label: "Owner", email: "owner@bumicharcoal.com" },
    { label: "Admin", email: "admin@bumicharcoal.com" },
    { label: "Client", email: "buyer@albaraka-trading.ae" },
  ];

  return (
    <div className="portal flex min-h-[100dvh] flex-col lg:flex-row">
      {/* Left: brand side. Quiet, warm, with the shipment route as its one illustration. */}
      <aside className="grid-lines relative flex flex-col justify-between overflow-hidden border-r border-[var(--color-rule)] bg-[#f1e8dc] px-6 py-6 sm:px-10 lg:w-[52%] lg:py-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/images/logo-mark.png" alt="" width={26} height={35} className="h-[35px] w-auto" priority />
            <span className="leading-tight">
              <span className="block text-[15px] font-bold text-[var(--color-tx)]">Bumi Charcoal</span>
              <span className="block text-[11px] text-[var(--color-tx-soft)]">PT Bumi Perkasa Nanjaya</span>
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-[var(--color-tx-soft)] transition hover:text-[var(--color-tx)] lg:hidden"
          >
            <ArrowLeft size={14} />
            Website
          </Link>
        </div>

        <motion.div
          className="hidden lg:block"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="mb-5 block h-[3px] w-12 rounded-full bg-[var(--color-ember)]" aria-hidden="true" />
          <p className="max-w-md text-[30px] leading-[1.15] font-bold tracking-[-0.025em] text-[var(--color-tx)]">
            From our kilns in Central Java to your port.
          </p>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[var(--color-tx-soft)]">
            Check where your order is, download its documents, and see the latest arrival date whenever you need to.
          </p>
          <div className="mt-7 max-w-[440px]">
            <RouteMap />
          </div>
        </motion.div>

        <Link
          href="/"
          className="hidden w-fit items-center gap-1.5 text-sm text-[var(--color-tx-soft)] transition hover:text-[var(--color-tx)] lg:inline-flex"
        >
          <ArrowLeft size={14} />
          Back to website
        </Link>
      </aside>

      {/* Right: the form */}
      <main className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-[380px]">
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-[var(--color-tx)]">Sign in</h1>
          <p className="mt-1.5 text-sm text-[var(--color-tx-soft)]">Use the email your Bumi Charcoal contact set up for you.</p>

          {infoMsg && !errorMsg && (
            <div role="status" className="mt-6 flex items-start gap-2.5 rounded-xl bg-[var(--color-leaf-tint)] px-3.5 py-3 text-sm text-[var(--color-leaf)]">
              <CheckCircle size={18} weight="fill" className="mt-px shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-[var(--color-clay-tint)] px-3.5 py-3 text-sm text-[var(--color-clay)]">
              <WarningCircle size={18} weight="fill" className="mt-px shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="p-label">Email</label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="p-input"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="p-label">Password</label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="p-input"
              />
            </div>

            <button type="submit" disabled={isLoading} className="p-btn p-btn-primary mt-2 w-full py-3!">
              {isLoading ? (
                <>
                  <SpinnerGap size={18} className="animate-spin" />
                  Signing in…
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="mt-6 text-sm text-[var(--color-tx-soft)]">
            Don&apos;t have an account yet? Your sales contact at Bumi Charcoal can create one for you.
          </p>

          {/* Demo accounts: only when NEXT_PUBLIC_DEMO_MODE=true (demo/staging environments) */}
          {DEMO_MODE && (
            <div className="mt-8 rounded-xl bg-[var(--color-sunk)] p-4">
              <p className="text-sm font-medium text-[var(--color-tx)]">Try a demo account</p>
              <p className="mt-0.5 text-xs text-[var(--color-tx-soft)]">Fills in the form for you.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {demoAccounts.map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => setDemoCredentials(d.email)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                      email === d.email
                        ? "bg-[var(--color-dye)] text-white"
                        : "bg-[var(--color-card)] text-[var(--color-tx)] hover:bg-white/70"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
