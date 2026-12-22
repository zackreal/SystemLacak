"use client";

import { Archive, Storefront, Tag } from "@phosphor-icons/react";
import { Stagger, StaggerItem } from "@/components/public/motion";
import { Section, SectionHead } from "@/components/public/ui";

const looks = [
  { Icon: Archive, tile: "bg-[var(--color-sunk)] text-[var(--color-tx)]" },
  { Icon: Storefront, tile: "bg-[var(--color-husk-tint)] text-[var(--color-husk)]" },
  { Icon: Tag, tile: "bg-[var(--color-dye-tint)] text-[var(--color-dye)]" },
];

const options = [
  {
    title: "Master cartons",
    sizes: "10 kg or 20 kg",
    desc: "Five-ply, double-wall cartons made for sea freight. They stand up to humidity and heavy stacking in the container.",
    points: ["Export markings printed on the box", "Moisture-resistant coating"],
  },
  {
    title: "Inner boxes",
    sizes: "1 kg, 2 kg or 5 kg",
    desc: "Smaller boxes with a sealed food-grade plastic liner inside. They keep the charcoal dry and are ready for a shop shelf.",
    points: ["Full-colour print", "Matt or gloss finish"],
  },
  {
    title: "Your own brand",
    sizes: "Private label",
    desc: "We make the charcoal and pack it under your name. Send us your artwork, or work it out with our team, and we'll prepare print-ready files.",
    points: ["You approve a proof before printing", "Barcodes and QR codes", "Kept confidential"],
  },
];

export function PackagingSection() {
  return (
    <Section id="packaging" tone="canvas">
      <SectionHead
        title="Packed the way your market needs it"
        intro="Plain export cartons for wholesale, retail boxes for shops, or fully branded packs under your own label."
      />

      <Stagger className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
        {options.map((o, idx) => {
          const { Icon, tile } = looks[idx];
          return (
          <StaggerItem key={o.title} className="h-full">
          <article className="group flex h-full flex-col rounded-[14px] border border-[#dedad3] bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#1d1b19] hover:shadow-[0_24px_40px_-30px_rgba(29,27,25,0.6)]">
            <span className={`mb-6 flex h-14 w-14 items-center justify-center rounded-xl transition-transform duration-500 group-hover:rotate-[-6deg] group-hover:scale-110 ${tile}`}>
              <Icon size={28} weight="duotone" />
            </span>
            <p className="text-[14px] text-[var(--color-husk)]">{o.sizes}</p>
            <h3 className="mt-1 text-[19px] font-semibold">{o.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{o.desc}</p>
            <ul className="mt-5 space-y-1.5 text-[14px]">
              {o.points.map((pt) => (
                <li key={pt} className="flex gap-2.5">
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-husk)]" />
                  {pt}
                </li>
              ))}
            </ul>
            <a href="#rfq" className="mt-auto pt-7 text-[15px] font-medium text-[var(--color-dye)] hover:underline">
              Ask about this packaging
            </a>
          </article>
          </StaggerItem>
          );
        })}
      </Stagger>
    </Section>
  );
}
