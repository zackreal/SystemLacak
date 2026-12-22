"use client";

import { useState } from "react";
import { Section, SectionHead } from "@/components/public/ui";
import { Reveal, Stagger, StaggerItem } from "@/components/public/motion";

interface SpecItem {
  parameter: string;
  premium: string;
  medium: string;
  gradeA: string;
  gradeB: string;
  testMethod: string;
}

const specsData: SpecItem[] = [
  {
    parameter: "Moisture",
    premium: "Max 5.0%",
    medium: "Max 5.0%",
    gradeA: "Max 5.0%",
    gradeB: "Max 6.0%",
    testMethod: "ASTM D3173",
  },
  {
    parameter: "Ash",
    premium: "Max 2.0% - 2.5%",
    medium: "Max 2.8% - 3.0%",
    gradeA: "Max 5.0%",
    gradeB: "Max 7.0%",
    testMethod: "ASTM D3174",
  },
  {
    parameter: "Volatile matter",
    premium: "Max 14.5%",
    medium: "Max 15.0%",
    gradeA: "Max 16.0%",
    gradeB: "Max 17.5%",
    testMethod: "ASTM D3175",
  },
  {
    parameter: "Fixed carbon",
    premium: "Min 80.0%",
    medium: "Min 75.0%",
    gradeA: "Min 75.0%",
    gradeB: "Min 70.0%",
    testMethod: "By difference",
  },
  {
    parameter: "Heat (gross calorific value)",
    premium: "Min 7,500 kcal/kg",
    medium: "Min 7,100 kcal/kg",
    gradeA: "Min 7,000 kcal/kg",
    gradeB: "Min 6,800 kcal/kg",
    testMethod: "Bomb calorimeter",
  },
  {
    parameter: "Ash colour",
    premium: "White to light silver",
    medium: "Silver grey",
    gradeA: "Greyish white",
    gradeB: "Grey",
    testMethod: "Visual check",
  },
  {
    parameter: "Drop test (3× from 1.5 m)",
    premium: "100% intact, no cracks",
    medium: "Min 95% intact",
    gradeA: "Heavy duty, high density",
    gradeB: "Standard, solid",
    testMethod: "Standard drop test",
  },
  {
    parameter: "When lit",
    premium: "No smell, no smoke",
    medium: "No smell, no smoke",
    gradeA: "Clean, natural burn",
    gradeB: "Clean, natural burn",
    testMethod: "Controlled burn test",
  },
];

const grades: { name: string; pick: (r: SpecItem) => string }[] = [
  { name: "Premium", pick: (r) => r.premium },
  { name: "Medium", pick: (r) => r.medium },
  { name: "Grade A", pick: (r) => r.gradeA },
  { name: "Grade B", pick: (r) => r.gradeB },
];

export function SpecPreviewSection() {
  const [col, setCol] = useState<number | null>(null);
  const hl = (idx: number) => (col === idx ? "bg-[#eef1f8]" : "");

  return (
    <Section id="specs" tone="canvas">
      <SectionHead
        title="Four grades, tested batch by batch"
        intro="Independent labs, including Carsurin and Sucofindo, test our batches. You get the certificate of analysis for your own shipment, and we can send a 1–2 kg sample first."
        action={
          <a href="#rfq" className="s-btn s-btn-outline">
            Ask for a lab report or sample
          </a>
        }
      />

      {/* Desktop table */}
      <Reveal className="mt-10 hidden overflow-hidden rounded-[14px] border border-[#dedad3] bg-white md:block">
        <table className="w-full text-left text-[14px]" onMouseLeave={() => setCol(null)}>
          <thead>
            <tr className="border-b border-[#1d1b19] bg-[#1d1b19] text-[13px] text-white">
              <th className="px-6 py-3.5 font-semibold">What we measure</th>
              {grades.map((g, idx) => (
                <th
                  key={g.name}
                  onMouseEnter={() => setCol(idx)}
                  className={`cursor-default px-4 py-3.5 font-semibold transition-colors ${col === idx ? "bg-[#2f4580]" : ""}`}
                >
                  {g.name}
                </th>
              ))}
              <th className="px-6 py-3.5 font-semibold text-white/70">How it&apos;s tested</th>
            </tr>
          </thead>
          <Stagger as="tbody">
            {specsData.map((row) => (
              <StaggerItem as="tr" key={row.parameter} className="border-b border-[#ebe8e2] transition-colors last:border-0 hover:bg-[#faf9f6]">
                <td className="px-6 py-3 font-medium">{row.parameter}</td>
                {grades.map((g, idx) => (
                  <td
                    key={g.name}
                    onMouseEnter={() => setCol(idx)}
                    className={`px-4 py-3 tabular-nums transition-colors ${hl(idx)} ${idx === 0 ? "font-semibold" : "text-[#4a4540]"}`}
                  >
                    {g.pick(row)}
                  </td>
                ))}
                <td className="px-6 py-3 text-[#6b655d]">{row.testMethod}</td>
              </StaggerItem>
            ))}
          </Stagger>
        </table>
      </Reveal>

      {/* Mobile list */}
      <Stagger as="dl" className="mt-8 divide-y divide-[#ebe8e2] rounded-[14px] border border-[#dedad3] bg-white px-5 md:hidden">
        {specsData.map((row) => (
          <StaggerItem key={row.parameter} className="py-4">
            <dt className="text-[15px] font-semibold">{row.parameter}</dt>
            <dd className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[14px]">
              {grades.map((g) => (
                <span key={g.name}>
                  <span className="block text-[12px] text-[#6b655d]">{g.name}</span>
                  {g.pick(row)}
                </span>
              ))}
            </dd>
          </StaggerItem>
        ))}
      </Stagger>

      <p className="mt-5 text-[14px] text-[#6b655d]">
        Not sure which grade fits? Tell us how your customers will use it and we&apos;ll recommend one.
      </p>
    </Section>
  );
}
