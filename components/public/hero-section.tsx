"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { LAND_DOTS, PORTS } from "@/components/public/world-map-data";
import { CountUp, EASE } from "@/components/public/motion";

const ORIGIN = PORTS["Semarang"];
const DESTINATIONS = [
  { name: "Jebel Ali", country: "UAE", code: "AEJEA", dx: 9, dy: -8, anchor: "start" },
  { name: "Jeddah", country: "Saudi Arabia", code: "SAJED", dx: -9, dy: 12, anchor: "end" },
  { name: "Hamburg", country: "Germany", code: "DEHAM", dx: 9, dy: -7, anchor: "start" },
  { name: "Busan", country: "South Korea", code: "KRPUS", dx: 9, dy: -7, anchor: "start" },
  { name: "Sydney", country: "Australia", code: "AUSYD", dx: -9, dy: 14, anchor: "end" },
] as const;

/** Crop of the world map that holds every route: Europe to the western Pacific. */
const VIEW = { x: 440, y: 28, w: 520, h: 316 };

/** Curved route from Semarang to a port, bowed away from the equator so it reads as a sea lane. */
function routePath(to: [number, number]) {
  const [x1, y1] = ORIGIN;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const bow = Math.min(120, dist * 0.35);
  const cy = my - bow * (y2 < y1 ? 1 : -0.4);
  const cx = mx + (x2 > x1 ? -bow * 0.25 : bow * 0.15);
  return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
}

const landPath = (() => {
  let d = "";
  for (let i = 0; i < LAND_DOTS.length; i += 2) {
    const x = LAND_DOTS[i];
    const y = LAND_DOTS[i + 1];
    d += `M${x - 1.25} ${y}a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0 -2.5 0`;
  }
  return d;
})();

export function RouteMap() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);

  return (
    <div className="overflow-hidden rounded-xl border border-[#dedad3] bg-white shadow-[0_30px_60px_-36px_rgba(29,27,25,0.45)]">
      <div className="flex items-center justify-between gap-4 border-b border-[#ebe8e2] px-5 py-3.5">
        <p className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e2661f] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e2661f]" />
          </span>
          Example routes from Tanjung Emas
        </p>
        <p className="hidden text-[12px] text-[#6b655d] sm:block">IDSRG, Semarang</p>
      </div>

      <div className="relative bg-[#fbfaf8] px-2 pt-4 pb-2">
        <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="h-auto w-full" role="img" aria-label="World map with shipping routes from Semarang to Jebel Ali, Jeddah, Hamburg, Busan and Sydney">
          <path d={landPath} fill="#b3a998" />

          {DESTINATIONS.map((dst, i) => {
            const d = routePath(PORTS[dst.name]);
            const dim = active && active !== dst.name;
            const [px, py] = PORTS[dst.name];
            return (
              <g key={dst.name} style={{ opacity: dim ? 0.18 : 1, transition: "opacity 300ms" }}>
                <motion.path
                  d={d}
                  fill="none"
                  stroke="#2f4580"
                  strokeWidth={active === dst.name ? 2.2 : 1.4}
                  strokeLinecap="round"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.6, ease: EASE, delay: 0.5 + i * 0.25 }}
                />
                {!reduce && (
                  <circle r="3.2" fill="#e2661f">
                    <animateMotion dur={`${5 + i * 0.8}s`} begin={`${2.2 + i * 0.25}s`} repeatCount="indefinite" path={d} />
                  </circle>
                )}
                <motion.g
                  initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.6 + i * 0.25, duration: 0.5 }}
                  style={{ transformOrigin: `${px}px ${py}px` }}
                >
                  <circle cx={px} cy={py} r="3.6" fill="#fff" stroke="#2f4580" strokeWidth="1.8" />
                  <text
                    x={px + dst.dx}
                    y={py + dst.dy}
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#1d1b19"
                    textAnchor={dst.anchor}
                    fontFamily="inherit"
                    paintOrder="stroke"
                    stroke="#fbfaf8"
                    strokeWidth="3"
                  >
                    {dst.name}
                  </text>
                </motion.g>
              </g>
            );
          })}

          {/* Origin */}
          <circle cx={ORIGIN[0]} cy={ORIGIN[1]} r="4" fill="#e2661f" className={reduce ? undefined : "port-pulse"} />
          <circle cx={ORIGIN[0]} cy={ORIGIN[1]} r="4.6" fill="#e2661f" stroke="#fff" strokeWidth="1.8" />
          <text x={ORIGIN[0] - 8} y={ORIGIN[1] + 17} fontSize="11.5" fontWeight="700" fill="#1d1b19" fontFamily="inherit" paintOrder="stroke" stroke="#fbfaf8" strokeWidth="3">
            Semarang
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-[#ebe8e2] px-4 py-3">
        {DESTINATIONS.map((dst) => (
          <button
            key={dst.name}
            type="button"
            onMouseEnter={() => setActive(dst.name)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(dst.name)}
            onBlur={() => setActive(null)}
            className={`rounded-md border px-2.5 py-1 text-[12px] transition ${
              active === dst.name ? "border-[#2f4580] bg-[#eef1f8] text-[#2f4580]" : "border-[#e4e0d9] text-[#4a4540] hover:border-[#cfcac1]"
            }`}
          >
            <span className="font-semibold">{dst.code}</span> {dst.name}
          </button>
        ))}
        <span className="self-center px-1 text-[12px] text-[#6b655d]">and any port you name</span>
      </div>
    </div>
  );
}

const headline = ["Coconut", "charcoal", "briquettes,", "made", "in", "Indonesia", "and", "shipped", "to", "your", "port."];

const stats = [
  { to: 7500, suffix: "", unit: "kcal/kg", label: "Heat value, premium grade" },
  { to: 26, suffix: " t", unit: "", label: "Per 40ft high cube container" },
  { to: 72, suffix: " h", unit: "", label: "Slow drying for every batch" },
  { to: 12, suffix: " mo", unit: "", label: "Batch samples kept on file" },
];

export function HeroSection() {
  const reduce = useReducedMotion();
  return (
    <section className="grid-lines relative overflow-hidden border-b border-[#dedad3]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#f5f4f0] to-transparent" />
      <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 pt-12 pb-12 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:pt-16 lg:pb-16">
        <div>
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}
            className="inline-flex items-center gap-2 rounded-md border border-[#dedad3] bg-white px-3 py-1.5 text-[13px] font-medium text-[#4a4540]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#b98a57]" />
            PT Bumi Perkasa Nanjaya, Indonesian exporter
          </motion.p>

          <h1 className="mt-5 text-[clamp(2rem,3.7vw,3.1rem)] leading-[1.08] font-bold tracking-[-0.03em] text-[#1d1b19]">
            {headline.map((w, i) => (
              <motion.span
                key={i}
                className="mr-[0.24em] inline-block"
                initial={reduce ? false : { opacity: 0, y: "0.5em", filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.055 }}
              >
                {w}
              </motion.span>
            ))}
          </h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.7 }}
            className="mt-5 max-w-[34rem] text-[16px] leading-relaxed text-[#4a4540]"
          >
            We produce briquettes to each buyer&apos;s spec, test every batch with an independent lab, and handle the export paperwork from
            Semarang. Pick FOB, CFR or CIF, and follow your container online until it reaches port.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.85 }}
            className="mt-7 flex flex-wrap gap-3"
          >
            <Link href="#rfq" className="s-btn s-btn-primary s-btn-lg group">
              Request a quote
              <ArrowRight size={16} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link href="#products" className="s-btn s-btn-outline s-btn-lg">
              See what we make
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, ease: EASE, delay: 0.25 }}
        >
          <RouteMap />
        </motion.div>
      </div>

      {/* Numbers strip */}
      <div className="relative border-t border-[#dedad3] bg-white">
        <dl className="mx-auto grid max-w-[1240px] grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`px-5 py-6 sm:px-8 ${i > 0 ? "lg:border-l" : ""} ${i % 2 === 1 ? "border-l" : ""} ${i >= 2 ? "border-t lg:border-t-0" : ""} border-[#ebe8e2]`}
            >
              <dd className="text-[26px] font-bold tracking-[-0.02em] text-[#1d1b19] sm:text-[30px]">
                <CountUp to={s.to} suffix={s.suffix} />
                {s.unit && <span className="ml-1.5 text-[15px] font-semibold text-[#6b655d]">{s.unit}</span>}
              </dd>
              <dt className="mt-1 text-[13px] text-[#6b655d]">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
