"use client";

import { Handshake, Flask, Package, Boat } from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";
import { Section, SectionHead } from "@/components/public/ui";
import { EASE, Stagger, StaggerItem } from "@/components/public/motion";

const steps = [
  { Icon: Handshake, title: "We agree on the order", desc: "Shape, size, grade, packaging, Incoterm and price. A 50% deposit books your production slot." },
  { Icon: Flask, title: "We make and test it", desc: "Drop and burn tests through the run, then an outside lab checks the batch." },
  { Icon: Package, title: "We pack and do the paperwork", desc: "Cartons are sealed and marked. We prepare the MSDS, certificate of origin and customs declaration." },
  { Icon: Boat, title: "We load and ship", desc: "The container is trucked to Tanjung Emas, loaded on the vessel, and the bill of lading is released." },
];

const terms = [
  { label: "Minimum order", value: "One 20ft container", note: "About 18 tons. A 40ft high cube (about 26 tons) brings the freight cost per ton down a lot." },
  { label: "Payment", value: "50% deposit, 50% balance", note: "By bank transfer. The balance is due at container stuffing or against a copy of the bill of lading." },
  { label: "Incoterms", value: "FOB, CFR or CIF", note: "Shipped from Tanjung Emas, Semarang, with major lines such as Maersk, MSC and CMA CGM." },
  { label: "Dangerous goods", value: "UN 1361, class 4.2", note: "Charcoal ships as dangerous goods. We supply the MSDS, self-heating test certificate, certificate of origin and PEB." },
];

export function SourcingTimelineSection() {
  const reduce = useReducedMotion();
  return (
    <Section id="ordering" tone="canvas">
      <SectionHead
        title="How ordering works"
        intro="Four steps from the first conversation to a container at sea. You'll know which one we're on the whole way through."
      />

      <div className="relative mt-14">
        <div className="absolute top-[27px] right-[12.5%] left-[12.5%] hidden h-[2px] bg-[#dedad3] md:block" aria-hidden="true" />
        <motion.div
          aria-hidden="true"
          className="absolute top-[27px] right-[12.5%] left-[12.5%] hidden h-[2px] origin-left bg-[#2f4580] md:block"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: "0px 0px -100px 0px" }}
          transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
        />
        <Stagger as="ol" className="relative grid grid-cols-1 gap-10 md:grid-cols-4 md:gap-6">
          {steps.map(({ Icon, title, desc }, idx) => (
            <StaggerItem as="li" key={title} className="group flex gap-4 md:block">
              <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#2f4580] bg-white text-[#2f4580] shadow-[0_0_0_8px_#f5f4f0] transition duration-300 group-hover:-translate-y-1 group-hover:bg-[#2f4580] group-hover:text-white md:mx-auto">
                <Icon size={26} weight="duotone" />
              </span>
              <div className="md:mt-5 md:text-center">
                <p className="text-[12px] font-semibold text-[#9a948b]">Step {idx + 1}</p>
                <h3 className="mt-0.5 text-[16px] font-bold">{title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-[#4a4540]">{desc}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>

      <Stagger as="dl" className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {terms.map((t) => (
          <StaggerItem
            key={t.label}
            className="rounded-[14px] border border-[#dedad3] bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#1d1b19] hover:shadow-[0_20px_40px_-30px_rgba(29,27,25,0.6)]"
          >
            <dt className="text-[13px] font-semibold text-[#9c6e45]">{t.label}</dt>
            <dd>
              <span className="mt-1 block text-[17px] font-bold">{t.value}</span>
              <span className="mt-2 block text-[14px] leading-relaxed text-[#4a4540]">{t.note}</span>
            </dd>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}
