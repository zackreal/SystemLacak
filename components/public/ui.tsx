"use client";

/** Building blocks shared by the public website sections. */

import { motion, useReducedMotion } from "motion/react";
import { EASE } from "@/components/public/motion";

type Tone = "canvas" | "card" | "husk" | "ink";

const toneClass: Record<Tone, string> = {
  canvas: "bg-[#f5f4f0] text-[#1d1b19]",
  card: "bg-white text-[#1d1b19]",
  husk: "bg-[#f1e8dc] text-[#1d1b19]",
  ink: "grid-lines-dark bg-[#1d1b19] text-[#f5f4f0]",
};

export function Section({
  id,
  tone = "canvas",
  children,
  className = "",
}: {
  id?: string;
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-24 border-b border-[#dedad3] px-5 py-20 sm:px-8 lg:py-24 ${toneClass[tone]} ${className}`}>
      <div className="mx-auto max-w-[1240px]">{children}</div>
    </section>
  );
}

export function SectionHead({
  title,
  intro,
  action,
  dark = false,
}: {
  title: string;
  intro?: React.ReactNode;
  action?: React.ReactNode;
  dark?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl">
        <motion.span
          aria-hidden="true"
          className="mb-5 block h-[3px] w-12 origin-left rounded-full bg-[#e2661f]"
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: EASE }}
        />
        <motion.h2
          className="text-[clamp(1.65rem,2.7vw,2.25rem)] leading-[1.15] font-bold tracking-[-0.025em]"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -60px 0px" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          {title}
        </motion.h2>
        {intro && (
          <motion.p
            className={`mt-3 text-[16px] leading-relaxed ${dark ? "text-[#f5f4f0]/70" : "text-[#4a4540]"}`}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -60px 0px" }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
          >
            {intro}
          </motion.p>
        )}
      </div>
      {action && (
        <motion.div
          initial={reduce ? false : { opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.2 }}
        >
          {action}
        </motion.div>
      )}
    </div>
  );
}
