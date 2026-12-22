"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FilePdf, ArrowRight } from "@phosphor-icons/react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Reveal, EASE } from "@/components/public/motion";
import { Section, SectionHead } from "@/components/public/ui";
import { Journey } from "@/components/portal/journey";

interface DemoMilestone {
  id: number;
  phase: string;
  title: string;
  date: string;
  location: string;
  status: "completed" | "in_progress" | "upcoming";
  notes: string;
}

const demoMilestones: DemoMilestone[] = [
  {
    id: 1,
    phase: "Production",
    title: "Order confirmed",
    date: "12 Oct 2026",
    location: "Jakarta Headquarters",
    status: "completed",
    notes: "Sales contract signed, deposit confirmed for 1x40ft HC.",
  },
  {
    id: 2,
    phase: "Production",
    title: "Deposit received",
    date: "14 Oct 2026",
    location: "Finance Escrow Account",
    status: "completed",
    notes: "50% initial down payment verified via wire transfer.",
  },
  {
    id: 3,
    phase: "Production",
    title: "Quality check and lab test",
    date: "22 Oct 2026",
    location: "Semarang Facility Lab",
    status: "completed",
    notes: "Ash content 2.2%, moisture 4.8%, zero crack drop-test passed.",
  },
  {
    id: 4,
    phase: "Packing & Docs",
    title: "Packing done",
    date: "25 Oct 2026",
    location: "Semarang Packing Hall",
    status: "completed",
    notes: "Custom 1kg branded inner boxes with 10kg master cartons loaded.",
  },
  {
    id: 5,
    phase: "Packing & Docs",
    title: "Container stuffing",
    date: "27 Oct 2026",
    location: "Semarang Container Yard",
    status: "completed",
    notes: "Container MSKU8392019 stuffed and sealed under surveyor inspection.",
  },
  {
    id: 6,
    phase: "Packing & Docs",
    title: "Export documents",
    date: "28 Oct 2026",
    location: "Customs Office Tanjung Emas",
    status: "completed",
    notes: "UN 1361 Dangerous Goods certificate, MSDS, and PEB cleared.",
  },
  {
    id: 7,
    phase: "Shipping",
    title: "Loaded at port",
    date: "29 Oct 2026",
    location: "Port of Tanjung Emas (IDSRG)",
    status: "completed",
    notes: "Container lifted onto carrier vessel feeder stack.",
  },
  {
    id: 8,
    phase: "Shipping",
    title: "On board, B/L released",
    date: "31 Oct 2026",
    location: "MV Maersk Genoa Voy 401W",
    status: "completed",
    notes: "Official Original Bill of Lading issued and published to portal.",
  },
  {
    id: 9,
    phase: "Shipping",
    title: "In transit",
    date: "14 Nov 2026",
    location: "Arabian Sea (En route to Jebel Ali)",
    status: "in_progress",
    notes: "Vessel underway. Current ETA: 21 Nov 2026 18:00 UTC.",
  },
  {
    id: 10,
    phase: "Delivery",
    title: "Arrived at port",
    date: "Est. 21 Nov 2026",
    location: "Port of Jebel Ali (AEJEA), Dubai",
    status: "upcoming",
    notes: "Pending arrival and discharge at container terminal.",
  },
];

export function TrackDemoSection() {
  const current = demoMilestones.find((m) => m.status === "in_progress") ?? demoMilestones[0];
  const reduce = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const inView = useInView(panelRef, { margin: "0px 0px -150px 0px" });
  const [step, setStep] = useState<number>(reduce ? current.id : 1);
  const [autoplay, setAutoplay] = useState(!reduce);

  // Walk through the shipment once it's on screen, then rest on the current step.
  useEffect(() => {
    if (!autoplay || !inView) return;
    if (step >= current.id) {
      setAutoplay(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), step === 1 ? 700 : 650);
    return () => clearTimeout(t);
  }, [autoplay, inView, step, current.id]);

  const selected = demoMilestones[step - 1];

  return (
    <Section id="track-demo" tone="husk">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
        <div>
          <SectionHead
            title="Follow your container without chasing anyone"
            intro="Every buyer gets a sign-in. See which step your order is on, the latest arrival date, and each document as soon as it's ready."
          />
          <Reveal delay={0.2}>
            <Link href="/login" className="s-btn s-btn-dark group mt-8">
              Sign in to track an order
              <ArrowRight size={15} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </div>

        <Reveal y={40}>
          <div ref={panelRef} className="rounded-[16px] border border-[#dccbb5] bg-white p-6 shadow-[0_30px_60px_-34px_rgba(29,27,25,0.45)] sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ebe8e2] pb-5">
              <div>
                <p className="text-[12px] font-semibold text-[#9a948b]">Example order BC-2026-001</p>
                <p className="mt-1 text-[18px] font-bold leading-tight">Semarang to Jebel Ali, Dubai</p>
                <p className="mt-1 text-[14px] text-[#6b655d]">26 tons, 25 mm cubes, 40ft high cube</p>
              </div>
              <div className="rounded-lg bg-[#1d1b19] px-4 py-2.5 text-right text-white">
                <p className="text-[11px] text-white/60">Expected arrival</p>
                <p className="text-[16px] font-bold">21 Nov 2026</p>
              </div>
            </div>

            <div className="mt-6">
              <Journey step={step} total={demoMilestones.length} size="full" tone={step >= current.id ? "ok" : "ok"} labels={demoMilestones.map((m) => m.title)} />
              <div className="mt-3 grid grid-cols-10 gap-0.5" role="tablist" aria-label="Steps">
                {demoMilestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={step === m.id}
                    aria-label={m.title}
                    onClick={() => {
                      setAutoplay(false);
                      setStep(m.id);
                    }}
                    className={`h-7 rounded-md text-[12px] tabular-nums transition ${
                      step === m.id ? "bg-[#2f4580] font-bold text-white" : "text-[#9a948b] hover:bg-[#f5f4f0]"
                    }`}
                  >
                    {m.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-5 min-h-[118px] overflow-hidden rounded-xl border border-[#ebe8e2] bg-[#faf9f6]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selected.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[15px] font-bold">{selected.title}</p>
                    <p className="text-[12px] text-[#6b655d]">{selected.date}</p>
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#6b655d]">{selected.location}</p>
                  <p className="mt-2 text-[14px] leading-relaxed">{selected.notes}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {["Bill of lading", "Certificate of analysis"].map((d, i) => (
                <motion.div
                  key={d}
                  initial={{ opacity: 0.35 }}
                  animate={{ opacity: step >= 8 + i ? 1 : 0.35 }}
                  className="flex items-center gap-2.5 rounded-lg border border-[#ebe8e2] px-3 py-2.5 text-[14px]"
                >
                  <FilePdf size={18} weight="fill" className="text-[#b0463a]" />
                  {d}
                  <span className="ml-auto text-[12px] text-[#6b655d]">{step >= 8 + i ? "Ready" : "Pending"}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}
