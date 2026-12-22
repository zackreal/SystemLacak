import type { Metadata } from "next";
import { DemoArticle } from "@/components/demo-article";
import seed from "@/lib/demo/seed.json";

export const dynamicParams = false;
export const generateStaticParams = () => seed.articles.filter((a) => a.isPublished).map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = seed.articles.find((a) => a.slug === slug);
  return { title: `${article?.title ?? "Article"} | Bumi Charcoal`, description: article?.excerpt };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  return <DemoArticle slug={(await params).slug} />;
}
