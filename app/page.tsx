import { prisma } from "@/lib/prisma";
import { HomeInteractiveView } from "@/components/public/home-interactive-view";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [galleryRaw, articlesRaw] = await Promise.all([
    prisma.galleryItem.findMany({
      where: { isPublished: true },
      orderBy: { projectDate: "desc" },
      take: 12,
    }),
    prisma.article.findMany({
      where: { isPublished: true },
      orderBy: { publishedAt: "desc" },
      take: 6,
    }),
  ]);

  const galleryItems = galleryRaw.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    location: g.location,
    caption: g.caption,
    imageUrl: g.imageUrl,
    projectDate: g.projectDate.toISOString(),
  }));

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

  return <HomeInteractiveView galleryItems={galleryItems} articles={articles} />;
}
