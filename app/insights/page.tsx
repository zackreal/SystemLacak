import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { InsightsDirectoryView } from "@/components/public/insights-directory-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Articles | Bumi Charcoal",
  description:
    "Factory dispatches, technical specifications, UN 1361 export compliance, and container loading updates from PT Bumi Perkasa Nanjaya.",
};

export default async function InsightsPage() {
  const articlesRaw = await prisma.article.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
  });

  const articles = articlesRaw.map((a) => ({
    id: a.id,
    slug: a.slug,
    category: a.category,
    title: a.title,
    excerpt: a.excerpt,
    coverImageUrl: a.coverImageUrl,
    authorName: a.authorName,
    publishedAt: a.publishedAt.toISOString(),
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
            <h1 className="mt-3 text-[clamp(1.9rem,3.4vw,2.6rem)] font-semibold leading-[1.08] tracking-[-0.025em]">Articles</h1>
            <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-[var(--color-tx-soft)]">
              Shipments going out, news from the factory, and practical notes on importing coconut charcoal.
            </p>
          </div>
        </section>
        <InsightsDirectoryView articles={articles} />
      </main>
      <SiteFooter />
    </div>
  );
}
