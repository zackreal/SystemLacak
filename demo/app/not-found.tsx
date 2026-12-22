"use client";

import { useEffect, useState } from "react";
import { DemoArticle } from "@/components/demo-article";
import { useDemo } from "@/lib/demo/store";
import OriginalNotFound from "@/components/original-not-found";

/** Artikel yang dibuat pengunjung tidak punya berkas HTML, jadi dirender dari sini. */
export default function NotFound() {
  const s = useDemo();
  const [slug, setSlug] = useState<string | null>(null);
  useEffect(() => setSlug(window.location.pathname.match(/\/insights\/([^/]+)\/?$/)?.[1] ?? null), []);
  if (slug && s?.articles.some((a) => a.slug === slug && a.isPublished)) return <DemoArticle slug={slug} />;
  return <OriginalNotFound />;
}
