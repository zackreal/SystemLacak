"use client";

import { currentUser, mutate, newId, type DemoState } from "@/lib/demo/store";

export interface GalleryInput { title: string; category: string; location?: string; caption: string; imageUrl: string; projectDate?: string; isPublished: boolean }
export interface ArticleInput { id?: string; title: string; category: string; excerpt: string; content: string; coverImageUrl?: string; authorName?: string; isPublished: boolean }
type Result = { success: boolean; error?: string; slug?: string; itemId?: string };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const isSafeImageUrl = (url: string) => /^(data:image\/(jpeg|png|webp);|https?:\/\/)/.test(url) || url.startsWith(`${BASE}/images/`);
const DENIED: Result = { success: false, error: "Unauthorized. Admin privileges required." };

function change(fn: (s: DemoState) => Result): Result {
  return currentUser(["admin"]) ? mutate(fn) : DENIED;
}

export async function createGalleryItemAction(data: GalleryInput): Promise<Result> {
  if (!data.title.trim() || !data.caption.trim() || !data.imageUrl.trim()) return { success: false, error: "Title, caption, and image are required." };
  if (!isSafeImageUrl(data.imageUrl.trim())) return { success: false, error: "Please upload an image or provide a valid http(s) or local image path." };
  return change((s) => {
    const id = newId("gal");
    const now = new Date().toISOString();
    s.gallery.unshift({ id, title: data.title.trim(), category: data.category.trim() || "Loading & Stuffing", location: data.location?.trim() || null, caption: data.caption.trim(), imageUrl: data.imageUrl.trim(), projectDate: data.projectDate ? new Date(data.projectDate).toISOString() : now, isPublished: data.isPublished, createdAt: now });
    return { success: true, itemId: id };
  });
}

export async function toggleGalleryPublishAction(id: string, isPublished: boolean): Promise<Result> {
  return change((s) => { s.gallery.filter((g) => g.id === id).forEach((g) => { g.isPublished = isPublished; }); return { success: true }; });
}

export async function deleteGalleryItemAction(id: string): Promise<Result> {
  return change((s) => { s.gallery = s.gallery.filter((g) => g.id !== id); return { success: true }; });
}

export async function saveArticleAction(data: ArticleInput): Promise<Result> {
  if (!data.title.trim() || !data.excerpt.trim() || !data.content.trim()) return { success: false, error: "Title, short summary, and article content are required." };
  const cover = data.coverImageUrl?.trim() || null;
  if (cover && !isSafeImageUrl(cover)) return { success: false, error: "Cover image URL must be an uploaded media file or valid URL." };
  return change((s) => {
    const fields = { title: data.title.trim(), category: data.category.trim() || "Factory Activity", excerpt: data.excerpt.trim(), content: data.content.trim(), coverImageUrl: cover, authorName: data.authorName?.trim() || "Bumi Charcoal Export Desk", isPublished: data.isPublished };
    const existing = data.id ? s.articles.find((a) => a.id === data.id) : undefined;
    if (existing) {
      Object.assign(existing, fields);
      return { success: true, slug: existing.slug };
    }
    const base = fields.title.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/[\s-]+/g, "-").slice(0, 72) || "article";
    const slug = s.articles.some((a) => a.slug === base) ? `${base}-${Date.now().toString().slice(-4)}` : base;
    const now = new Date().toISOString();
    s.articles.unshift({ id: newId("art"), slug, ...fields, publishedAt: now, createdAt: now });
    return { success: true, slug };
  });
}

export async function toggleArticlePublishAction(id: string, isPublished: boolean): Promise<Result> {
  return change((s) => { s.articles.filter((a) => a.id === id).forEach((a) => { a.isPublished = isPublished; }); return { success: true }; });
}

export async function deleteArticleAction(id: string): Promise<Result> {
  return change((s) => { s.articles = s.articles.filter((a) => a.id !== id); return { success: true }; });
}
