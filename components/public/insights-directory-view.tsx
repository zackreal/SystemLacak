"use client";

import { useState } from "react";
import Link from "next/link";
import { PublicArticleCard } from "@/components/public/insights-faq-section";
import { MagnifyingGlass } from "@phosphor-icons/react";
import { formatDate as formatDateWib } from "@/lib/format";

interface InsightsDirectoryViewProps {
  articles: PublicArticleCard[];
}

export function InsightsDirectoryView({ articles }: InsightsDirectoryViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");

  const categories = ["All", ...Array.from(new Set(articles.map((a) => a.category)))];

  const filtered = articles.filter((art) => {
    const matchesCategory = selectedCategory === "All" || art.category === selectedCategory;
    const matchesSearch =
      art.title.toLowerCase().includes(search.toLowerCase()) ||
      art.excerpt.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const formatDate = (iso: string) => formatDateWib(iso);

  return (
    <section className="px-5 pt-10 pb-24 sm:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {categories.length > 2 &&
              categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-4 py-2 text-[14px] transition ${
                    selectedCategory === cat
                      ? "bg-[var(--color-tx)] text-white"
                      : "bg-[var(--color-card)] text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]"
                  }`}
                >
                  {cat === "All" ? "Everything" : cat}
                </button>
              ))}
          </div>
          <div className="relative w-full sm:w-72">
            <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--color-tx-faint)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search articles"
              aria-label="Search articles"
              className="p-input rounded-full! py-2.5! pl-10!"
            />
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((art) => (
              <Link key={art.id} href={`/insights/${art.slug}`} className="group">
                <span className="block aspect-[16/10] overflow-hidden rounded-[14px] bg-[var(--color-husk-tint)]">
                  {art.coverImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={art.coverImageUrl} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
                  )}
                </span>
                <span className="mt-4 block text-[13px] text-[var(--color-tx-soft)]">
                  {art.category}, {formatDate(art.publishedAt)}
                </span>
                <span className="mt-1 block text-[18px] font-semibold leading-snug tracking-[-0.01em] transition group-hover:text-[var(--color-dye)]">
                  {art.title}
                </span>
                <span className="mt-2 line-clamp-3 block text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{art.excerpt}</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-12 rounded-[14px] bg-[var(--color-card)] p-12 text-center text-[15px] text-[var(--color-tx-soft)]">
            {articles.length === 0 ? "No articles yet." : "Nothing matches that. Try another word or topic."}
          </p>
        )}
      </div>
    </section>
  );
}
