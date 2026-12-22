"use client";

import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { SpinnerGap, WarningCircle } from "@phosphor-icons/react";
import { changePasswordAction } from "@/app/actions/account";

export default function ChangePasswordPage() {
  const { data: session } = useSession();
  const mustChange = Boolean((session?.user as { mustChangePassword?: boolean } | undefined)?.mustChangePassword);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);
    try {
      const res = await changePasswordAction({ currentPassword, newPassword, confirmPassword });
      if (!res.success) {
        setErrorMsg(res.error || "Your password wasn't changed. Try again.");
        return;
      }
      // Sesi lama menyimpan status "wajib ganti password"; login ulang agar token baru dibuat.
      await signOut({ callbackUrl: "/login?changed=1" });
    } catch {
      setErrorMsg("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const fields = [
    { id: "current", label: mustChange ? "Temporary password" : "Current password", hint: mustChange ? "The one you received from Bumi Charcoal." : undefined, value: currentPassword, set: setCurrentPassword, auto: "current-password" },
    { id: "new", label: "New password", hint: "At least 10 characters, with letters and numbers.", value: newPassword, set: setNewPassword, auto: "new-password" },
    { id: "confirm", label: "Type it again", hint: undefined, value: confirmPassword, set: setConfirmPassword, auto: "new-password" },
  ];

  return (
    <main className="portal flex min-h-[100dvh] items-center justify-center px-6 py-12">
      <div className="p-panel w-full max-w-[420px] p-8 shadow-[0_1px_2px_rgba(43,40,37,0.04),0_12px_32px_-12px_rgba(43,40,37,0.12)]">
        <h1 className="text-2xl font-semibold">{mustChange ? "Set your own password" : "Change password"}</h1>
        <p className="mt-1.5 text-sm text-[var(--color-tx-soft)]">
          {mustChange
            ? "You signed in with a temporary password. Pick a new one to finish setting up your account."
            : "You'll be signed out afterwards so you can sign in with the new one."}
        </p>

        {errorMsg && (
          <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-xl bg-[var(--color-clay-tint)] px-3.5 py-3 text-sm text-[var(--color-clay)]">
            <WarningCircle size={18} weight="fill" className="mt-px shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {fields.map((f) => (
            <div key={f.id}>
              <label htmlFor={`pw-${f.id}`} className="p-label">{f.label}</label>
              <input
                id={`pw-${f.id}`}
                type="password"
                required
                autoComplete={f.auto}
                value={f.value}
                onChange={(e) => f.set(e.target.value)}
                className="p-input"
              />
              {f.hint && <p className="p-hint">{f.hint}</p>}
            </div>
          ))}

          <button type="submit" disabled={isLoading} className="p-btn p-btn-primary mt-2 w-full py-3!">
            {isLoading && <SpinnerGap size={18} className="animate-spin" />}
            {isLoading ? "Saving…" : "Save password"}
          </button>
        </form>
      </div>
    </main>
  );
}
