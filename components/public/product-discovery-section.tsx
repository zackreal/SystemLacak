"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { Section, SectionHead } from "@/components/public/ui";
import { Reveal, Stagger, StaggerItem, TiltCard } from "@/components/public/motion";

/* Small illustrations of each briquette shape */

function CubeArt() {
  const a = 30;
  const w = a * 0.866;
  const h = a * 0.5;
  const cube = (cx: number, cy: number, key: number) => (
    <g key={key}>
      <polygon points={`${cx - w},${cy} ${cx},${cy + h} ${cx},${cy + h + a} ${cx - w},${cy + a}`} fill="#2c2825" />
      <polygon points={`${cx},${cy + h} ${cx + w},${cy} ${cx + w},${cy + a} ${cx},${cy + h + a}`} fill="#1f1c1a" />
      <polygon points={`${cx},${cy - h} ${cx + w},${cy} ${cx},${cy + h} ${cx - w},${cy}`} fill="#4a4540" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className="h-auto w-full" aria-hidden="true">
      <ellipse cx="80" cy="104" rx="60" ry="9" fill="#2b2825" opacity="0.1" />
      {cube(52, 58, 1)}
      {cube(108, 58, 2)}
      {cube(80, 28, 3)}
    </svg>
  );
}

function HexArt() {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, n) => `${cx + r * Math.cos((Math.PI / 3) * n)},${cy + r * Math.sin((Math.PI / 3) * n)}`).join(" ");
  const piece = (cx: number, cy: number, key: number) => (
    <g key={key}>
      <polygon points={hex(cx + 9, cy - 6, 23)} fill="#1f1c1a" />
      <polygon points={hex(cx, cy, 23)} fill="#3d3833" stroke="#5c554e" strokeWidth="1.2" />
      <circle cx={cx} cy={cy} r="6" fill="#171513" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className="h-auto w-full" aria-hidden="true">
      <ellipse cx="80" cy="104" rx="60" ry="9" fill="#2b2825" opacity="0.1" />
      {piece(50, 72, 1)}
      {piece(106, 72, 2)}
      {piece(78, 38, 3)}
    </svg>
  );
}

function PillowArt() {
  const pillow = (cx: number, cy: number, key: number) => (
    <g key={key}>
      <ellipse cx={cx + 4} cy={cy + 6} rx="26" ry="17" fill="#1f1c1a" />
      <ellipse cx={cx} cy={cy} rx="26" ry="17" fill="#3d3833" />
      <path d={`M ${cx - 18} ${cy - 2} Q ${cx} ${cy - 12} ${cx + 18} ${cy - 2}`} fill="none" stroke="#5c554e" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 120" className="h-auto w-full" aria-hidden="true">
      <ellipse cx="80" cy="104" rx="60" ry="9" fill="#2b2825" opacity="0.1" />
      {pillow(52, 76, 1)}
      {pillow(108, 76, 2)}
      {pillow(80, 46, 3)}
    </svg>
  );
}

function CustomArt() {
  return (
    <svg viewBox="0 0 160 120" className="h-auto w-full" aria-hidden="true">
      <ellipse cx="80" cy="104" rx="60" ry="9" fill="#2b2825" opacity="0.1" />
      <rect x="44" y="36" width="72" height="56" rx="14" fill="none" stroke="#9c6e45" strokeWidth="2" strokeDasharray="5 6" />
      <path d="M80 50 v28 M66 64 h28" stroke="#9c6e45" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const shapes = [
  { name: "Cubes", detail: "25, 26 or 27 mm, or the size you need", Art: CubeArt },
  { name: "Hexagonal", detail: "Extruded, with a hole through the centre", Art: HexArt },
  { name: "Pillow", detail: "Smooth, rounded briquettes", Art: PillowArt },
  { name: "Your own spec", detail: "Send us the size, shape or sample you have in mind", Art: CustomArt },
];

const options = [
  { label: "Grade", value: "Four grades, from premium low-ash to economical. See the numbers below." },
  { label: "Packaging", value: "Bulk cartons, retail boxes, or your own brand." },
  { label: "Use", value: "Whatever your customers need it for. Tell us and we'll suggest a spec." },
];

export function ProductDiscoverySection() {
  return (
    <Section id="products" tone="card">
      <SectionHead
        title="One product, made to your order"
        intro="Coconut shell charcoal briquettes, bound with a little food-grade tapioca and nothing else. You choose the shape, size, grade and packaging; we produce to that spec."
      />

      <Stagger className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {shapes.map(({ name, detail, Art }) => (
          <StaggerItem key={name}>
            <TiltCard className="h-full">
              <a
                href="#rfq"
                className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-[#e4e0d9] bg-white transition-[border-color,box-shadow] duration-300 hover:border-[#1d1b19] hover:shadow-[0_24px_40px_-28px_rgba(29,27,25,0.55)]"
              >
                <span className="grid-lines relative block bg-[#f1e8dc] px-6 pt-6 pb-3">
                  <span className="mx-auto block max-w-[170px] transition-transform duration-500 group-hover:-translate-y-2 group-hover:scale-105">
                    <Art />
                  </span>
                </span>
                <span className="flex flex-1 flex-col px-5 pt-4 pb-5">
                  <span className="text-[16px] font-bold">{name}</span>
                  <span className="mt-1 text-[14px] leading-snug text-[#6b655d]">{detail}</span>
                  <span className="mt-auto flex items-center gap-1.5 pt-4 text-[13px] font-semibold text-[#2f4580]">
                    Ask about this
                    <ArrowRight size={13} weight="bold" className="transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </span>
              </a>
            </TiltCard>
          </StaggerItem>
        ))}
      </Stagger>

      <Stagger as="dl" className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-[14px] border border-[#e4e0d9] bg-[#e4e0d9] md:grid-cols-3">
        {options.map((o) => (
          <StaggerItem key={o.label} className="bg-white px-6 py-5">
            <dt className="text-[15px] font-bold">{o.label}</dt>
            <dd className="mt-1 text-[14px] leading-relaxed text-[#6b655d]">{o.value}</dd>
          </StaggerItem>
        ))}
      </Stagger>

      <Reveal className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[14px] bg-[#1d1b19] px-6 py-5 text-white">
        <p className="text-[15px] text-white/80">
          Minimum order: <span className="font-semibold text-white">one 20ft container, about 18 tons.</span> A 1–2 kg sample is free; you only
          pay the courier.
        </p>
        <a href="#rfq" className="s-btn s-btn-light">
          Ask for a price
        </a>
      </Reveal>
    </Section>
  );
}
