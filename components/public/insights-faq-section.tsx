"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "@phosphor-icons/react";
import { Section, SectionHead } from "@/components/public/ui";
import { AnimatePresence, motion } from "motion/react";
import { Stagger, StaggerItem } from "@/components/public/motion";
import { formatDate as formatDateWib } from "@/lib/format";

export interface PublicArticleCard {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  authorName: string;
  publishedAt: string;
}

interface InsightsFaqSectionProps {
  articles: PublicArticleCard[];
}

const faqs = [
  {
    q: "What's the minimum order?",
    a: "One 20ft full container, which holds about 16 to 18 tons depending on the packaging. If you'll be ordering regularly, a 40ft high cube (about 26 tons) costs a lot less in freight per ton.",
  },
  {
    q: "Can we try a sample first?",
    a: "Yes. We send 1 to 2 kg by DHL or FedEx within 3 to 5 working days. The charcoal is free; you only pay the courier.",
  },
  {
    q: "How does payment work?",
    a: "A 50% deposit by bank transfer when the contract is signed, so we can start production. The other 50% is due before the container is stuffed, or against a copy of the bill of lading.",
  },
  {
    q: "Can you make a shape or size you don't list?",
    a: "Usually, yes. Send us the dimensions, a drawing or a sample, and tell us what it's for. We'll confirm what's possible, suggest a grade, and can send a test batch before you commit to a container.",
  },
  {
    q: "Why coconut shell charcoal from Indonesia?",
    a: "Indonesian coconut shell is dense and low in natural volatiles. Carbonised properly, it gives strong heat (up to 7,500 kcal/kg), burns without smell, and leaves little ash.",
  },
  {
    q: "How does order tracking work?",
    a: "When your order is confirmed, we create a sign-in for your company. You can see each step from production and lab testing to loading, the voyage and arrival, and download the bill of lading, invoice, certificate of analysis and MSDS.",
  },
];

export function InsightsFaqSection({ articles }: InsightsFaqSectionProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const formatDate = (iso: string) => formatDateWib(iso);

  return (
    <Section id="insights" tone="card">
      <div className="grid grid-cols-1 gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20">
        <div>
          <SectionHead
            title="News and guides"
            intro="Shipments going out, what's happening at the factory, and practical notes on importing charcoal."
            action={
              <Link href="/insights" className="s-btn s-btn-outline">
                All articles
              </Link>
            }
          />
          {articles.length === 0 ? (
            <p className="mt-8 text-[15px] text-[var(--color-tx-soft)]">No articles yet.</p>
          ) : (
            <Stagger as="ul" className="mt-8 divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)]">
              {articles.slice(0, 4).map((art) => (
                <StaggerItem as="li" key={art.id}>
                  <Link href={`/insights/${art.slug}`} className="group flex gap-5 py-5">
                    {art.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={art.coverImageUrl} alt="" className="hidden h-20 w-28 shrink-0 rounded-lg object-cover transition duration-500 group-hover:scale-105 sm:block" />
                    )}
                    <span className="min-w-0">
                      <span className="block text-[13px] text-[var(--color-tx-soft)]">
                        {art.category}, {formatDate(art.publishedAt)}
                      </span>
                      <span className="mt-0.5 block text-[16px] font-medium leading-snug transition group-hover:text-[var(--color-dye)]">
                        {art.title}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{art.excerpt}</span>
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>

        <div>
          <h2 className="text-[clamp(1.6rem,2.6vw,2.15rem)] font-semibold leading-[1.15] tracking-[-0.02em]">Common questions</h2>
          <div className="mt-8 space-y-2">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className={`rounded-[12px] border transition ${isOpen ? "border-[#1d1b19] bg-[#f5f4f0]" : "border-[#e4e0d9] hover:border-[#cfcac1]"}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-medium"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <Plus size={18} className={`shrink-0 text-[var(--color-tx-soft)] transition-transform duration-200 ${isOpen ? "rotate-45" : ""}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-5 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{faq.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Section>
  );
}
