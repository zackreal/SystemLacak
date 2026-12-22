"use client";

import { useRef } from "react";
import { Leaf, Funnel, Drop, Cube, Thermometer, Flask } from "@phosphor-icons/react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { Section, SectionHead } from "@/components/public/ui";
import { EASE } from "@/components/public/motion";

const stages = [
  {
    Icon: Leaf,
    title: "Choosing the shells",
    check: "Mature, sun-dried coconut shell only",
    desc: "Shells come from plantations we know in Indonesia. Raw charcoal with too much soil or debris is turned away at the gate.",
  },
  {
    Icon: Funnel,
    title: "Crushing and sieving",
    check: "Even, fine powder",
    desc: "A magnet pulls out any metal, then the charcoal is milled in stages so the briquettes have no air pockets or weak spots.",
  },
  {
    Icon: Drop,
    title: "Mixing with a natural binder",
    check: "Food-grade tapioca, 3 to 5%",
    desc: "No accelerants, nitrates or synthetic binders, so the smoke has no chemical smell.",
  },
  {
    Icon: Cube,
    title: "Pressing",
    check: "Dense blocks, clean edges",
    desc: "The mix is pressed under high hydraulic pressure and cut to the shape and size on your order.",
  },
  {
    Icon: Thermometer,
    title: "Drying for up to 72 hours",
    check: "Moisture below 5%",
    desc: "Briquettes dry slowly in heated chambers so the core is fully cured and won't crack in transit.",
  },
  {
    Icon: Flask,
    title: "Lab check before loading",
    check: "Certificate of analysis per batch",
    desc: "An outside lab tests ash, moisture, fixed carbon and heat value. We keep a sample of each batch for 12 months.",
  },
];

export function QualitySection() {
  const listRef = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 70%", "end 60%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });

  return (
    <Section id="quality" tone="card">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionHead
            title="From shell to sealed carton"
            intro="Ash that drops, a bad smell or an uneven burn means complaints for you. So every batch goes through the same steps, and an outside lab checks it before it's loaded."
          />
          <a href="#rfq" className="s-btn s-btn-dark mt-8">
            Ask for a batch certificate
          </a>
        </div>

        <ol ref={listRef} className="relative">
          {/* Track + scroll-linked fill */}
          <span className="absolute top-3 bottom-3 left-[23px] w-[2px] bg-[#ebe8e2]" aria-hidden="true" />
          <motion.span
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[23px] w-[2px] origin-top bg-[#e2661f]"
            style={{ scaleY: reduce ? 1 : fill }}
          />
          {stages.map(({ Icon, title, check, desc }, idx) => (
            <motion.li
              key={title}
              className="relative flex gap-6 pb-10 last:pb-0"
              initial={reduce ? false : { opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "0px 0px -120px 0px" }}
              transition={{ duration: 0.7, ease: EASE }}
            >
              <motion.span
                className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-white"
                initial={reduce ? false : { borderColor: "#ebe8e2", color: "#9a948b" }}
                whileInView={{ borderColor: "#e2661f", color: "#c4541a" }}
                viewport={{ margin: "0px 0px -45% 0px" }}
                transition={{ duration: 0.4 }}
              >
                <Icon size={24} weight="duotone" />
              </motion.span>
              <div className="pt-1">
                <p className="text-[12px] font-semibold text-[#9a948b]">Step {idx + 1}</p>
                <h3 className="text-[17px] font-bold">{title}</h3>
                <p className="mt-0.5 text-[14px] font-medium text-[#9c6e45]">{check}</p>
                <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-[#4a4540]">{desc}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
