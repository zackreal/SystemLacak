"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface GalleryInput {
  title: string;
  category: string;
  location?: string;
  caption: string;
  imageUrl: string;
  projectDate?: string;
  isPublished: boolean;
}

export interface ArticleInput {
  id?: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverImageUrl?: string;
  authorName?: string;
  isPublished: boolean;
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72);
  return base || "article";
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("/api/media/") ||
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://")
  );
}

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string }).role !== "admin") {
    return null;
  }
  return session.user as { id: string; role: string; name?: string };
}

export async function createGalleryItemAction(data: GalleryInput) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized. Admin privileges required." };
  }

  if (!data.title?.trim() || !data.caption?.trim() || !data.imageUrl?.trim()) {
    return { success: false, error: "Title, caption, and image are required." };
  }

  if (!isSafeImageUrl(data.imageUrl)) {
    return { success: false, error: "Please upload an image or provide a valid http(s) or local image path." };
  }

  try {
    const item = await prisma.galleryItem.create({
      data: {
        title: data.title.trim(),
        category: data.category.trim() || "Loading & Stuffing",
        location: data.location?.trim() || null,
        caption: data.caption.trim(),
        imageUrl: data.imageUrl.trim(),
        projectDate: data.projectDate ? new Date(data.projectDate) : new Date(),
        isPublished: Boolean(data.isPublished),
        createdById: admin.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "CREATE_GALLERY_ITEM",
        entity: "gallery",
        entityId: item.id,
        details: JSON.stringify({ title: item.title, category: item.category, isPublished: item.isPublished }),
      },
    });

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/admin");
    return { success: true, itemId: item.id };
  } catch (err) {
    console.error("Failed to create gallery item:", err);
    return { success: false, error: "Failed to save gallery project." };
  }
}

export async function toggleGalleryPublishAction(id: string, isPublished: boolean) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized." };
  }

  try {
    await prisma.galleryItem.update({
      where: { id },
      data: { isPublished },
    });

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update publish status." };
  }
}

export async function deleteGalleryItemAction(id: string) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized." };
  }

  try {
    await prisma.galleryItem.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/gallery");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete gallery item." };
  }
}

export async function saveArticleAction(data: ArticleInput) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized. Admin privileges required." };
  }

  if (!data.title?.trim() || !data.excerpt?.trim() || !data.content?.trim()) {
    return { success: false, error: "Title, short summary, and article content are required." };
  }

  if (data.coverImageUrl?.trim() && !isSafeImageUrl(data.coverImageUrl)) {
    return { success: false, error: "Cover image URL must be an uploaded media file or valid URL." };
  }

  try {
    if (data.id) {
      const updated = await prisma.article.update({
        where: { id: data.id },
        data: {
          title: data.title.trim(),
          category: data.category.trim() || "Factory Activity",
          excerpt: data.excerpt.trim(),
          content: data.content.trim(),
          coverImageUrl: data.coverImageUrl?.trim() || null,
          authorName: data.authorName?.trim() || "Bumi Charcoal Export Desk",
          isPublished: Boolean(data.isPublished),
        },
      });

      revalidatePath("/");
      revalidatePath("/insights");
      revalidatePath(`/insights/${updated.slug}`);
      revalidatePath("/admin");
      return { success: true, slug: updated.slug };
    }

    const baseSlug = slugifyTitle(data.title);
    const existingSlug = await prisma.article.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await prisma.article.create({
      data: {
        slug,
        title: data.title.trim(),
        category: data.category.trim() || "Factory Activity",
        excerpt: data.excerpt.trim(),
        content: data.content.trim(),
        coverImageUrl: data.coverImageUrl?.trim() || null,
        authorName: data.authorName?.trim() || "Bumi Charcoal Export Desk",
        isPublished: Boolean(data.isPublished),
        publishedAt: new Date(),
        createdById: admin.id,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "CREATE_ARTICLE",
        entity: "article",
        entityId: created.id,
        details: JSON.stringify({ title: created.title, slug: created.slug, isPublished: created.isPublished }),
      },
    });

    revalidatePath("/");
    revalidatePath("/insights");
    revalidatePath(`/insights/${created.slug}`);
    revalidatePath("/admin");
    return { success: true, slug: created.slug };
  } catch (err) {
    console.error("Failed to save article:", err);
    return { success: false, error: "Failed to save article." };
  }
}

export async function toggleArticlePublishAction(id: string, isPublished: boolean) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized." };
  }

  try {
    const updated = await prisma.article.update({
      where: { id },
      data: { isPublished },
    });

    revalidatePath("/");
    revalidatePath("/insights");
    revalidatePath(`/insights/${updated.slug}`);
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update article status." };
  }
}

export async function deleteArticleAction(id: string) {
  const admin = await requireAdminSession();
  if (!admin) {
    return { success: false, error: "Unauthorized." };
  }

  try {
    await prisma.article.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/insights");
    revalidatePath("/admin");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete article." };
  }
}
