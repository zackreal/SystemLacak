"use client";

import { useState } from "react";
import { createClientAccountAction } from "@/app/actions/orders";
import { SpinnerGap, CheckCircle, Copy } from "@phosphor-icons/react";
import { ModalShell, FormError } from "@/components/portal/modal-shell";

interface CreateClientModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export function CreateClientModal({ onClose, onSuccess }: CreateClientModalProps) {
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [created, setCreated] = useState<{ email: string; tempPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [taxId, setTaxId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      const res = await createClientAccountAction({
        name,
        companyName,
        email,
        country,
        city,
        phone,
        taxId,
      });

      if (res.success) {
        // Tampilkan password sementara SEKALI. Admin menyampaikannya ke importir lewat kanal aman.
        setCreated({ email: res.client?.email ?? email, tempPassword: res.tempPassword ?? "" });
        onSuccess();
      } else {
        setErrorMsg(res.error || "The client wasn't added. Try again.");
      }
    } catch {
      setErrorMsg("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (created) {
    return (
      <ModalShell
        title="Client added"
        width="md"
        onClose={onClose}
        footer={
          <button type="button" onClick={onClose} className="p-btn p-btn-primary">
            Done
          </button>
        }
      >
        <div className="flex items-start gap-3 rounded-xl bg-[var(--color-leaf-tint)] p-4 text-sm text-[var(--color-leaf)]">
          <CheckCircle size={20} weight="fill" className="mt-px shrink-0" />
          <span>
            {created.email} can now sign in with the temporary password below. They&apos;ll be asked to choose their own the first time.
          </span>
        </div>

        <p className="mt-5 text-sm font-medium">Temporary password</p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 rounded-xl bg-[var(--color-sunk)] px-4 py-3 font-mono text-[15px] tracking-wide">{created.tempPassword}</code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(created.tempPassword);
              setCopied(true);
            }}
            className="p-btn p-btn-quiet"
          >
            {copied ? <CheckCircle size={16} weight="fill" className="text-[var(--color-leaf)]" /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <p className="mt-2 text-sm text-[var(--color-tx-soft)]">
          It&apos;s only shown this once. Send it to the buyer privately, for example by WhatsApp, not in the same email as their sign-in address.
        </p>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title="New client"
      subtitle="Creates a sign-in so the buyer can follow their orders."
      width="md"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" onClick={onClose} className="p-btn p-btn-ghost">
            Cancel
          </button>
          <button type="submit" disabled={isLoading} className="p-btn p-btn-primary">
            {isLoading && <SpinnerGap size={16} className="animate-spin" />}
            {isLoading ? "Adding…" : "Add client"}
          </button>
        </>
      }
    >
      {errorMsg && <FormError>{errorMsg}</FormError>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="cc-company" className="p-label">Company name</label>
          <input id="cc-company" type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Gulf Horizon Trading LLC" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-name" className="p-label">Contact person</label>
          <input id="cc-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Omar Al-Hashimi" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-email" className="p-label">Email for signing in</label>
          <input id="cc-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="buyer@company.com" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-country" className="p-label">Country</label>
          <input id="cc-country" type="text" required value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Saudi Arabia" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-city" className="p-label">
            City <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input id="cc-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Jeddah" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-phone" className="p-label">
            Phone or WhatsApp <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input id="cc-phone" type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+966 50 …" className="p-input" />
        </div>
        <div>
          <label htmlFor="cc-tax" className="p-label">
            Tax ID, VAT or EORI <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
          </label>
          <input id="cc-tax" type="text" value={taxId} onChange={(e) => setTaxId(e.target.value)} className="p-input" />
        </div>
      </div>
    </ModalShell>
  );
}
