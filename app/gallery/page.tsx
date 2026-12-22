import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { ProjectGallerySection } from "@/components/public/project-gallery-section";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery | Bumi Charcoal",
  description:
    "Explore verified project photos of Bumi Charcoal production, QA lab tests, private label OEM packaging, and container loading at Port of Tanjung Emas.",
};

export default async function GalleryPage() {
  const galleryRaw = await prisma.galleryItem.findMany({
    where: { isPublished: true },
    orderBy: { projectDate: "desc" },
  });

  const galleryItems = galleryRaw.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    location: g.location,
    caption: g.caption,
    imageUrl: g.imageUrl,
    projectDate: g.projectDate.toISOString(),
  }));

  return (
    <div className="site flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex-1">
        <section className="px-5 pt-12 sm:px-8 lg:pt-16">
          <div className="mx-auto max-w-[1200px]">
            <Link href="/" className="text-[14px] text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]">
              Home
            </Link>
            <h1 className="mt-3 text-[clamp(1.9rem,3.4vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.025em]">Gallery</h1>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[var(--color-tx-soft)]">
              Production, lab checks, packing and container loading, photographed as they happen.
            </p>
          </div>
        </section>

        <ProjectGallerySection items={galleryItems} mode="full" />

        <section className="bg-[var(--color-husk-tint)] px-5 py-16 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6">
            <div>
              <h2 className="text-[21px] font-semibold">Planning your next container?</h2>
              <p className="mt-1 text-[16px] text-[var(--color-tx-soft)]">Ask for specifications, a price or a sample.</p>
            </div>
            <Link href="/#rfq" className="s-btn s-btn-primary px-6! py-3!">
              Ask for a price
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
