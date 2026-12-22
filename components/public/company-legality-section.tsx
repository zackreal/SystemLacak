"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X, MagnifyingGlassPlus } from "@phosphor-icons/react";
import { Section, SectionHead } from "@/components/public/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/public/motion";

const docs = [
  { src: "/images/legalitas-pt-1.webp", title: "Business identification number (NIB)", detail: "0000000000000" },
  { src: "/images/legalitas-pt-2.webp", title: "Business classification (KBLI)", detail: "46900, wholesale trade" },
];

const facts = [
  { label: "Company", value: "PT Bumi Perkasa Nanjaya" },
  { label: "Trading as", value: "Bumi Charcoal" },
  { label: "NIB", value: "0000000000000" },
  { label: "KBLI", value: "46900, large-scale wholesale" },
  { label: "Tax ID (NPWP)", value: "0000000000000000" },
  { label: "Registered office", value: "Alamat disamarkan, Cakung, Jakarta Timur 13940" },
  { label: "Port of loading", value: "Tanjung Emas, Semarang" },
];

export function CompanyLegalitySection() {
  const [open, setOpen] = useState<(typeof docs)[number] | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <Section id="company" tone="card">
      <SectionHead
        title="Who you'd be buying from"
        intro="We're a registered Indonesian company with a business licence, tax number and the permits to clear exports through customs. Here are the details and the documents."
      />

      <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal x={-24} y={0} className="rounded-[14px] border border-[#dedad3] bg-[#f5f4f0] p-7">
          <Stagger as="dl" className="divide-y divide-[#dedad3]">
            {facts.map((f) => (
              <StaggerItem key={f.label} className="grid grid-cols-[130px_1fr] gap-4 py-3.5 text-[15px]">
                <dt className="text-[var(--color-tx-soft)]">{f.label}</dt>
                <dd className="tabular-nums">{f.value}</dd>
              </StaggerItem>
            ))}
          </Stagger>
          <a href="#rfq" className="s-btn s-btn-primary mt-6">
            Get in touch
          </a>
        </Reveal>

        <Stagger className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {docs.map((doc) => (
            <StaggerItem key={doc.src}>
            <button type="button" onClick={() => setOpen(doc)} className="group w-full text-left">
              <span className="relative block h-[380px] overflow-hidden rounded-[14px] border border-[#dedad3] bg-[#f5f4f0] transition duration-300 group-hover:border-[#1d1b19] group-hover:shadow-[0_24px_40px_-30px_rgba(29,27,25,0.6)]">
                <Image
                  src={doc.src}
                  alt={doc.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 30vw"
                  className="object-contain p-5 transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <span className="absolute right-4 bottom-4 flex items-center gap-1.5 rounded-full bg-[var(--color-card)] px-3 py-1.5 text-[13px] shadow-sm">
                  <MagnifyingGlassPlus size={15} />
                  Enlarge
                </span>
              </span>
              <span className="mt-3 block text-[15px] font-medium">{doc.title}</span>
              <span className="block text-[14px] text-[var(--color-tx-soft)]">{doc.detail}</span>
            </button>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2b2825]/70 p-4 backdrop-blur-sm"
          onClick={() => setOpen(null)}
          role="dialog"
          aria-modal="true"
          aria-label={open.title}
        >
          <div className="relative max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-[14px] bg-[var(--color-card)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4 px-6 py-4">
              <p className="font-medium">{open.title}</p>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-tx-soft)] hover:bg-[var(--color-sunk)]"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[80vh] overflow-auto px-6 pb-6">
              <Image src={open.src} alt={open.title} width={900} height={1200} className="w-full object-contain" />
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
