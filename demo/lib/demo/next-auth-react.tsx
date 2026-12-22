"use client";

/** Pengganti "next-auth/react" untuk demo statis: sesi disimpan di browser pengunjung. */
import { getState, hashPassword, mutate, useDemo } from "./store";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Password bersama akun contoh. Bukan rahasia: hanya membuka data fiktif di browser sendiri. */
const DEMO_PASSWORD = "bumi12345";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export async function signIn(_provider: string, opts: { email: string; password: string; redirect?: boolean; callbackUrl?: string }) {
  const user = getState().users.find((u) => u.email === opts.email.toLowerCase().trim() && u.status === "active");
  const ok = user && (user.passwordHash ? (await hashPassword(opts.password)) === user.passwordHash : opts.password === DEMO_PASSWORD);
  if (!user || !ok) return { error: "CredentialsSignin", ok: false };
  mutate((s) => { s.sessionUserId = user.id; });
  return { error: undefined, ok: true };
}

export async function signOut(opts?: { callbackUrl?: string }) {
  mutate((s) => { s.sessionUserId = null; });
  window.location.assign(`${BASE}${opts?.callbackUrl ?? "/"}`);
}

export function sessionPayload() {
  const s = getState();
  const u = s.users.find((x) => x.id === s.sessionUserId);
  return u ? { user: { id: u.id, name: u.name, email: u.email, role: u.role, companyName: u.companyName ?? "", mustChangePassword: Boolean(u.mustChangePassword) } } : {};
}

export function useSession() {
  const s = useDemo();
  return { data: s?.sessionUserId ? sessionPayload() : null, status: s ? (s.sessionUserId ? "authenticated" : "unauthenticated") : "loading" };
}
