import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { formatDate as formatDateWib } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const article = await prisma.article.findFirst({
    where: { slug, isPublished: true },
  });

  if (!article) {
    notFound();
  }

  const related = await prisma.article.findMany({
    where: { isPublished: true, id: { not: article.id } },
    orderBy: { publishedAt: "desc" },
    take: 3,
  });

  const paragraphs = article.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const formattedDate = formatDateWib(article.publishedAt);

  return (
    <div className="site flex min-h-[100dvh] flex-col">
      <SiteHeader />
      <main className="flex-1 px-5 pt-12 pb-24 sm:px-8 lg:pt-16">
        <article className="mx-auto max-w-[720px]">
          <Link href="/insights" className="text-[14px] text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]">
            Articles
          </Link>
          <p className="mt-6 text-[14px] text-[var(--color-husk)]">{article.category}</p>
          <h1 className="mt-2 text-[clamp(1.8rem,3.4vw,2.5rem)] font-semibold leading-[1.1] tracking-[-0.025em]">{article.title}</h1>
          <p className="mt-4 text-[14px] text-[var(--color-tx-soft)]">
            {article.authorName}, {formattedDate}
          </p>
          <p className="mt-5 text-[17px] leading-relaxed text-[var(--color-tx-soft)]">{article.excerpt}</p>

          {article.coverImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={article.coverImageUrl} alt="" className="mt-10 max-h-[460px] w-full rounded-[14px] object-cover" />
          )}

          <div className="mt-10 space-y-5 text-[16px] leading-[1.75]">
            {paragraphs.map((para, idx) => (
              <p key={idx} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-5 rounded-[14px] bg-[var(--color-husk-tint)] p-7">
            <div>
              <h2 className="text-[20px] font-semibold">Want a price or a sample?</h2>
              <p className="mt-1 text-[15px] text-[var(--color-tx-soft)]">For a 20ft or 40ft container, or 1–2 kg to test.</p>
            </div>
            <Link href="/#rfq" className="s-btn s-btn-primary">
              Ask for a price
            </Link>
          </div>
        </article>

        {related.length > 0 && (
          <aside className="mx-auto mt-20 max-w-[1000px]">
            <h2 className="text-[22px] font-semibold">Keep reading</h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((rel) => (
                <Link key={rel.id} href={`/insights/${rel.slug}`} className="group rounded-[14px] bg-[var(--color-card)] p-5 transition hover:bg-white">
                  <span className="block text-[13px] text-[var(--color-tx-soft)]">{rel.category}</span>
                  <span className="mt-1 line-clamp-3 block text-[16px] font-medium leading-snug group-hover:text-[var(--color-dye)]">{rel.title}</span>
                </Link>
              ))}
            </div>
          </aside>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
