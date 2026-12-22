"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "@phosphor-icons/react";
import { Section, SectionHead } from "@/components/public/ui";
import { Stagger, StaggerItem } from "@/components/public/motion";
import { formatDate as formatDateWib } from "@/lib/format";

export interface PublicGalleryItem {
  id: string;
  title: string;
  category: string;
  location: string | null;
  caption: string;
  imageUrl: string;
  projectDate: string;
}

interface ProjectGallerySectionProps {
  items: PublicGalleryItem[];
  mode?: "preview" | "full";
}

export function ProjectGallerySection({
  items,
  mode = "preview",
}: ProjectGallerySectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [lightboxItem, setLightboxItem] = useState<PublicGalleryItem | null>(null);

  const categories = [
    "All",
    ...Array.from(new Set(items.map((item) => item.category))),
  ];

  const filtered =
    selectedCategory === "All"
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const displayed = mode === "preview" ? filtered.slice(0, 6) : filtered;

  const formatDate = (iso: string) => formatDateWib(iso);

  useEffect(() => {
    if (!lightboxItem) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setLightboxItem(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightboxItem]);

  return (
    <Section id="gallery" tone={mode === "preview" ? "canvas" : "canvas"} className={mode === "full" ? "pt-10! lg:pt-12!" : ""}>
      {mode === "preview" && (
        <SectionHead
          title="From the factory floor to the port"
          intro="Photos from our kilns, the lab, packing runs and container loading at Tanjung Emas."
          action={
            <Link href="/gallery" className="s-btn s-btn-outline">
              See all photos
            </Link>
          }
        />
      )}

      {items.length > 0 && categories.length > 2 && (
        <div className={`flex flex-wrap gap-2 ${mode === "preview" ? "mt-10" : ""}`}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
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
      )}

      {displayed.length > 0 ? (
        <Stagger key={selectedCategory} className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayed.map((item) => (
            <StaggerItem key={item.id}>
            <button type="button" onClick={() => setLightboxItem(item)} className="group w-full text-left">
              <span className="block aspect-[4/3] overflow-hidden rounded-[14px] bg-[var(--color-sunk)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt={item.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
              </span>
              <span className="mt-3 block text-[13px] text-[var(--color-tx-soft)]">
                {item.category}, {formatDate(item.projectDate)}
              </span>
              <span className="mt-0.5 block text-[16px] font-medium leading-snug">{item.title}</span>
              {item.location && <span className="block text-[14px] text-[var(--color-tx-soft)]">{item.location}</span>}
            </button>
            </StaggerItem>
          ))}
        </Stagger>
      ) : (
        <p className="mt-10 rounded-[14px] bg-[var(--color-card)] p-12 text-center text-[15px] text-[var(--color-tx-soft)]">
          Photos will show up here as we publish them.
        </p>
      )}

      {lightboxItem && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#2b2825]/75 p-4 backdrop-blur-sm"
          onClick={() => setLightboxItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
        >
          <div className="relative w-full max-w-3xl overflow-hidden rounded-[14px] bg-[var(--color-card)]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-card)]/90 text-[var(--color-tx)] shadow-sm"
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <div className="max-h-[65vh] overflow-hidden bg-[var(--color-sunk)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lightboxItem.imageUrl} alt={lightboxItem.title} className="mx-auto max-h-[65vh] w-full object-contain" />
            </div>
            <div className="p-6">
              <p className="text-[13px] text-[var(--color-tx-soft)]">
                {lightboxItem.category}, {formatDate(lightboxItem.projectDate)}
                {lightboxItem.location && `, ${lightboxItem.location}`}
              </p>
              <h3 className="mt-1 text-[22px] font-semibold">{lightboxItem.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}
