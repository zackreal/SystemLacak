"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Section, SectionHead } from "@/components/public/ui";
import { CountUp, EASE } from "@/components/public/motion";

const SIZES = {
  "20ft": { label: "20ft container", tons: 18, cartons: 1800, volume: 33, cols: 8, rows: 5, width: 330 },
  "40hc": { label: "40ft high cube", tons: 26, cartons: 2600, volume: 76, cols: 16, rows: 6, width: 640 },
} as const;
type SizeKey = keyof typeof SIZES;

function ContainerDrawing({ size, play }: { size: SizeKey; play: boolean }) {
  const reduce = useReducedMotion();
  const spec = SIZES[size];
  const H = 40 + spec.rows * 26;
  const W = spec.width;
  const pad = 12;
  const cw = (W - pad * 2 - (spec.cols - 1) * 3) / spec.cols;
  const ch = 23;

  const boxes: { x: number; y: number; n: number }[] = [];
  let n = 0;
  for (let c = 0; c < spec.cols; c++) {
    for (let r = 0; r < spec.rows; r++) {
      boxes.push({ x: pad + c * (cw + 3), y: H - pad - (r + 1) * ch - r * 3, n: n++ });
    }
  }

  return (
    <svg viewBox={`-4 -24 ${W + 8} ${H + 50}`} className="h-auto w-full" role="img" aria-label={`${spec.label} loaded with cartons`}>
      {/* Container shell with corrugation */}
      <rect x="0" y="0" width={W} height={H} rx="4" fill="#2a2724" stroke="#5c554e" strokeWidth="2" />
      {Array.from({ length: Math.floor(W / 14) }, (_, i) => (
        <line key={i} x1={8 + i * 14} y1="4" x2={8 + i * 14} y2={H - 4} stroke="#ffffff" strokeOpacity="0.035" strokeWidth="6" />
      ))}
      <rect x={W - 6} y="6" width="4" height={H - 12} fill="#5c554e" />

      {/* Cartons */}
      {boxes.map((b) => (
        <motion.g
          key={`${size}-${b.n}`}
          initial={reduce || !play ? false : { opacity: 0, y: -40 }}
          animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: -40 }}
          transition={{ duration: 0.45, ease: EASE, delay: reduce ? 0 : 0.15 + b.n * (size === "20ft" ? 0.02 : 0.009) }}
        >
          <rect x={b.x} y={b.y} width={cw} height={ch} rx="2" fill="#c49a69" />
          <rect x={b.x} y={b.y + ch / 2 - 1.5} width={cw} height="3" fill="#a77f52" />
        </motion.g>
      ))}

      {/* Floor + wheels hint */}
      <rect x="-4" y={H} width={W + 8} height="6" rx="2" fill="#5c554e" />
      <text x="0" y="-8" fontSize="13" fill="#f5f4f0" opacity="0.6" fontFamily="inherit">
        {spec.label}
      </text>
    </svg>
  );
}

export function ContainerSection() {
  const [size, setSize] = useState<SizeKey>("40hc");
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -120px 0px" });
  const spec = SIZES[size];

  return (
    <Section id="container" tone="ink">
      <SectionHead
        dark
        title="What fits in one container"
        intro="Most buyers order by the full container. Here's roughly what a load looks like, packed in 10 kg export cartons."
        action={
          <div className="flex rounded-lg border border-white/15 bg-white/5 p-1" role="tablist" aria-label="Container size">
            {(Object.keys(SIZES) as SizeKey[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={size === k}
                onClick={() => setSize(k)}
                className={`relative rounded-md px-4 py-2 text-[14px] font-semibold transition-colors ${size === k ? "text-[#1d1b19]" : "text-white/70 hover:text-white"}`}
              >
                {size === k && (
                  <motion.span layoutId="container-tab" className="absolute inset-0 rounded-md bg-white" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                )}
                <span className="relative">{SIZES[k].label}</span>
              </button>
            ))}
          </div>
        }
      />

      <div ref={ref} className="mt-12 grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-[14px] border border-white/10 bg-white/[0.03] p-5 sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={size}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.4, ease: EASE }}
              className={size === "20ft" ? "mx-auto max-w-[360px]" : ""}
            >
              <ContainerDrawing size={size} play={inView} />
            </motion.div>
          </AnimatePresence>
        </div>

        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-[14px] border border-white/10 bg-white/10">
          {[
            { key: "w", label: "Net weight, about", value: spec.tons, suffix: " tons" },
            { key: "c", label: "10 kg cartons, about", value: spec.cartons, suffix: "" },
            { key: "v", label: "Container volume", value: spec.volume, suffix: " m³" },
          ].map((row) => (
            <div key={row.key + size} className="bg-[#1d1b19] px-6 py-5">
              <dt className="text-[13px] text-white/55">{row.label}</dt>
              <dd className="mt-1 text-[30px] font-bold tracking-[-0.02em] text-white">
                <CountUp to={row.value} suffix={row.suffix} duration={1.1} />
              </dd>
            </div>
          ))}
          <div className="bg-[#1d1b19] px-6 py-4 text-[13px] leading-relaxed text-white/55">
            Exact loads depend on the shape, grade and packaging you pick. We confirm the figures on your quotation.
          </div>
        </dl>
      </div>
    </Section>
  );
}
