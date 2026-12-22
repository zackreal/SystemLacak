"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  createGalleryItemAction,
  toggleGalleryPublishAction,
  deleteGalleryItemAction,
  saveArticleAction,
  toggleArticlePublishAction,
  deleteArticleAction,
} from "@/app/actions/content";
import { UploadSimple, SpinnerGap, ArrowSquareOut } from "@phosphor-icons/react";
import { formatDate as formatDateWib } from "@/lib/format";

export interface AdminGalleryItem {
  id: string;
  title: string;
  category: string;
  location: string | null;
  caption: string;
  imageUrl: string;
  projectDate: string;
  isPublished: boolean;
}

export interface AdminArticleItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverImageUrl: string | null;
  authorName: string;
  isPublished: boolean;
  publishedAt: string;
}

interface PublicContentManagerProps {
  galleryItems: AdminGalleryItem[];
  articles: AdminArticleItem[];
  onNotify: (message: string, kind?: "success" | "error") => void;
}

const GALLERY_CATEGORIES = [
  "Loading & Stuffing",
  "Production & Kiln",
  "Quality Lab",
  "Packaging OEM",
  "Shipment",
];

const ARTICLE_CATEGORIES = [
  "Factory Activity",
  "Shipment Dispatch",
  "Technical Guide",
  "Export Operations",
  "Compliance",
];

export function PublicContentManager({
  galleryItems,
  articles,
  onNotify,
}: PublicContentManagerProps) {
  const router = useRouter();
  const [section, setSection] = useState<"gallery" | "articles">("gallery");

  // Gallery Form State
  const [gTitle, setGTitle] = useState("");
  const [gCategory, setGCategory] = useState(GALLERY_CATEGORIES[0]);
  const [gLocation, setGLocation] = useState("");
  const [gDate, setGDate] = useState(new Date().toISOString().slice(0, 10));
  const [gCaption, setGCaption] = useState("");
  const [gImageUrl, setGImageUrl] = useState("");
  const [gFile, setGFile] = useState<File | null>(null);
  const [gPreviewUrl, setGPreviewUrl] = useState<string>("");
  const [gPublished, setGPublished] = useState(true);
  const [gSaving, setGSaving] = useState(false);
  const [gError, setGError] = useState("");

  // Article Form State
  const [editingArticleId, setEditingArticleId] = useState<string | undefined>(undefined);
  const [aTitle, setATitle] = useState("");
  const [aCategory, setACategory] = useState(ARTICLE_CATEGORIES[0]);
  const [aAuthor, setAAuthor] = useState("Bumi Charcoal Export Desk");
  const [aExcerpt, setAExcerpt] = useState("");
  const [aContent, setAContent] = useState("");
  const [aCoverUrl, setACoverUrl] = useState("");
  const [aFile, setAFile] = useState<File | null>(null);
  const [aPreviewUrl, setAPreviewUrl] = useState<string>("");
  const [aPublished, setAPublished] = useState(true);
  const [aSaving, setASaving] = useState(false);
  const [aError, setAError] = useState("");

  const uploadMediaImage = async (file: File, folder: "gallery" | "articles"): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", folder);

    const res = await fetch("/api/admin/media", {
      method: "POST",
      body: formData,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.url) {
      throw new Error(json.error || "The image didn't upload.");
    }
    return json.url as string;
  };

  const handleGallerySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGError("");

    if (!gFile && !gImageUrl.trim()) {
      setGError("Choose a photo, or paste a link to one.");
      return;
    }

    setGSaving(true);
    try {
      let finalUrl = gImageUrl.trim();
      if (gFile) {
        finalUrl = await uploadMediaImage(gFile, "gallery");
      }

      const res = await createGalleryItemAction({
        title: gTitle,
        category: gCategory,
        location: gLocation,
        caption: gCaption,
        imageUrl: finalUrl,
        projectDate: gDate,
        isPublished: gPublished,
      });

      if (!res.success) {
        setGError(res.error || "The photo wasn't saved. Try again.");
        return;
      }

      setGTitle("");
      setGLocation("");
      setGCaption("");
      setGImageUrl("");
      setGFile(null);
      setGPreviewUrl("");
      setGPublished(true);
      onNotify(gPublished ? "Photo added to the website gallery." : "Photo saved as a draft.");
      router.refresh();
    } catch (err: unknown) {
      setGError(err instanceof Error ? err.message : "The photo didn't upload. Try again.");
    } finally {
      setGSaving(false);
    }
  };

  const handleArticleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAError("");
    setASaving(true);

    try {
      let finalCoverUrl = aCoverUrl.trim();
      if (aFile) {
        finalCoverUrl = await uploadMediaImage(aFile, "articles");
      }

      const res = await saveArticleAction({
        id: editingArticleId,
        title: aTitle,
        category: aCategory,
        excerpt: aExcerpt,
        content: aContent,
        coverImageUrl: finalCoverUrl || undefined,
        authorName: aAuthor,
        isPublished: aPublished,
      });

      if (!res.success) {
        setAError(res.error || "The article wasn't saved. Try again.");
        return;
      }

      resetArticleForm();
      onNotify(
        editingArticleId ? "Article updated." : aPublished ? "Article published on the website." : "Article saved as a draft."
      );
      router.refresh();
    } catch (err: unknown) {
      setAError(err instanceof Error ? err.message : "The article wasn't saved. Try again.");
    } finally {
      setASaving(false);
    }
  };

  const resetArticleForm = () => {
    setEditingArticleId(undefined);
    setATitle("");
    setACategory(ARTICLE_CATEGORIES[0]);
    setAAuthor("Bumi Charcoal Export Desk");
    setAExcerpt("");
    setAContent("");
    setACoverUrl("");
    setAFile(null);
    setAPreviewUrl("");
    setAPublished(true);
    setAError("");
  };

  const handleEditArticle = (art: AdminArticleItem) => {
    setSection("articles");
    setEditingArticleId(art.id);
    setATitle(art.title);
    setACategory(art.category);
    setAAuthor(art.authorName);
    setAExcerpt(art.excerpt);
    setAContent(art.content);
    setACoverUrl(art.coverImageUrl || "");
    setAPreviewUrl(art.coverImageUrl || "");
    setAFile(null);
    setAPublished(art.isPublished);
    setAError("");
  };

  const formatDate = (iso: string) => formatDateWib(iso);

  const imageAccept = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-lg bg-[var(--color-sunk)] p-1" role="tablist" aria-label="Content type">
          {(
            [
              { key: "gallery", label: "Gallery photos", count: galleryItems.length },
              { key: "articles", label: "Articles", count: articles.length },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={section === t.key}
              onClick={() => setSection(t.key)}
              className={`rounded-md px-4 py-1.5 text-sm transition ${
                section === t.key
                  ? "bg-[var(--color-card)] font-medium shadow-[0_1px_2px_rgba(43,40,37,0.08)]"
                  : "text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]"
              }`}
            >
              {t.label} <span className="tabular-nums text-[var(--color-tx-faint)]">{t.count}</span>
            </button>
          ))}
        </div>
        <Link
          href={section === "gallery" ? "/gallery" : "/insights"}
          target="_blank"
          className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-dye)] hover:underline"
        >
          See it on the website
          <ArrowSquareOut size={14} />
        </Link>
      </div>

      {section === "gallery" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
          <form onSubmit={handleGallerySubmit} className="p-panel h-fit space-y-4 px-6 py-6">
            <div>
              <h2 className="text-lg font-semibold">Add a photo</h2>
              <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">Factory, lab, packing or loading shots for the website gallery.</p>
            </div>

            {gError && (
              <div role="alert" className="rounded-xl bg-[var(--color-clay-tint)] px-4 py-3 text-sm text-[var(--color-clay)]">
                {gError}
              </div>
            )}

            <div>
              <label className="flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#cfcac1] bg-[var(--color-canvas)] text-center transition hover:border-[var(--color-dye)]">
                {gPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={gPreviewUrl} alt="Preview" className="h-44 w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center px-4 py-8">
                    <UploadSimple size={22} className="text-[var(--color-tx-soft)]" />
                    <span className="mt-2 text-sm font-medium">Choose a photo</span>
                    <span className="mt-0.5 text-xs text-[var(--color-tx-soft)]">JPG, PNG or WEBP, up to 5 MB. Landscape works best.</span>
                  </span>
                )}
                <input
                  type="file"
                  accept={imageAccept}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setGFile(file);
                    if (file) setGPreviewUrl(URL.createObjectURL(file));
                  }}
                />
              </label>
              {gFile && <p className="mt-1.5 truncate text-xs text-[var(--color-tx-soft)]">{gFile.name}</p>}
              <input
                type="text"
                value={gImageUrl}
                onChange={(e) => {
                  setGImageUrl(e.target.value);
                  if (!gFile) setGPreviewUrl(e.target.value);
                }}
                placeholder="Or paste a link to an image"
                aria-label="Image link"
                className="p-input mt-2"
              />
            </div>

            <div>
              <label htmlFor="g-title" className="p-label">Title</label>
              <input id="g-title" type="text" required value={gTitle} onChange={(e) => setGTitle(e.target.value)} placeholder="Loading a 40ft container for Rotterdam" className="p-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="g-cat" className="p-label">Category</label>
                <select id="g-cat" value={gCategory} onChange={(e) => setGCategory(e.target.value)} className="p-input">
                  {GALLERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="g-date" className="p-label">Date</label>
                <input id="g-date" type="date" value={gDate} onChange={(e) => setGDate(e.target.value)} className="p-input" />
              </div>
            </div>
            <div>
              <label htmlFor="g-loc" className="p-label">
                Where <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
              </label>
              <input id="g-loc" type="text" value={gLocation} onChange={(e) => setGLocation(e.target.value)} placeholder="Tanjung Emas Port, Semarang" className="p-input" />
            </div>
            <div>
              <label htmlFor="g-cap" className="p-label">Caption</label>
              <textarea id="g-cap" required rows={3} value={gCaption} onChange={(e) => setGCaption(e.target.value)} placeholder="What's in the photo: volume, product, packing…" className="p-input" />
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={gPublished} onChange={(e) => setGPublished(e.target.checked)} className="h-4 w-4 accent-[var(--color-dye)]" />
              Show it on the website right away
            </label>
            <button type="submit" disabled={gSaving} className="p-btn p-btn-primary w-full">
              {gSaving && <SpinnerGap size={16} className="animate-spin" />}
              {gSaving ? "Saving…" : gPublished ? "Add to gallery" : "Save as draft"}
            </button>
          </form>

          <div className="grid h-fit grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {galleryItems.length === 0 && (
              <p className="text-sm text-[var(--color-tx-soft)] sm:col-span-2">No photos yet. Add the first one on the left.</p>
            )}
            {galleryItems.map((item) => (
              <article key={item.id} className="p-panel flex flex-col overflow-hidden">
                <div className="relative aspect-[4/3] bg-[var(--color-sunk)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.title} className={`h-full w-full object-cover ${item.isPublished ? "" : "opacity-60"}`} />
                  {!item.isPublished && (
                    <span className="absolute top-3 left-3 rounded-full bg-[var(--color-card)] px-2.5 py-1 text-xs font-medium">Draft</span>
                  )}
                </div>
                <div className="flex flex-1 flex-col px-4 pt-3 pb-4">
                  <p className="text-xs text-[var(--color-tx-soft)]">
                    {item.category}, {formatDate(item.projectDate)}
                  </p>
                  <h3 className="mt-0.5 text-sm font-semibold">{item.title}</h3>
                  {item.location && <p className="text-xs text-[var(--color-tx-soft)]">{item.location}</p>}
                  <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-[var(--color-tx-soft)]">{item.caption}</p>
                  <div className="mt-auto flex items-center gap-1 pt-3">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await toggleGalleryPublishAction(item.id, !item.isPublished);
                        if (!res.success) {
                          onNotify(res.error || "That didn't work. Try again.", "error");
                          return;
                        }
                        onNotify(item.isPublished ? "Hidden from the website." : "Now showing on the website.");
                        router.refresh();
                      }}
                      className="p-btn p-btn-quiet p-btn-sm"
                    >
                      {item.isPublished ? "Hide" : "Publish"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete “${item.title}”? This can't be undone.`)) return;
                        const res = await deleteGalleryItemAction(item.id);
                        if (!res.success) {
                          onNotify(res.error || "The photo wasn't deleted. Try again.", "error");
                          return;
                        }
                        onNotify("Photo deleted.");
                        router.refresh();
                      }}
                      className="p-btn p-btn-ghost p-btn-sm ml-auto text-[var(--color-clay)]!"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {section === "articles" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[440px_1fr]">
          <form onSubmit={handleArticleSubmit} className="p-panel h-fit space-y-4 px-6 py-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">{editingArticleId ? "Edit article" : "Write an article"}</h2>
                <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">News from the factory, shipments, or a short guide for buyers.</p>
              </div>
              {editingArticleId && (
                <button type="button" onClick={resetArticleForm} className="p-btn p-btn-ghost p-btn-sm">
                  Stop editing
                </button>
              )}
            </div>

            {aError && (
              <div role="alert" className="rounded-xl bg-[var(--color-clay-tint)] px-4 py-3 text-sm text-[var(--color-clay)]">
                {aError}
              </div>
            )}

            <div>
              <label htmlFor="a-title" className="p-label">Headline</label>
              <input id="a-title" type="text" required value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="December loading for a distributor in Hamburg" className="p-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="a-cat" className="p-label">Category</label>
                <select id="a-cat" value={aCategory} onChange={(e) => setACategory(e.target.value)} className="p-input">
                  {ARTICLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="a-author" className="p-label">Written by</label>
                <input id="a-author" type="text" value={aAuthor} onChange={(e) => setAAuthor(e.target.value)} className="p-input" />
              </div>
            </div>
            <div>
              <span className="p-label">
                Cover photo <span className="font-normal text-[var(--color-tx-soft)]">(optional)</span>
              </span>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-[#cfcac1] bg-[var(--color-canvas)] p-2 transition hover:border-[var(--color-dye)]">
                {aPreviewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={aPreviewUrl} alt="" className="h-12 w-16 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-12 w-16 items-center justify-center rounded-lg bg-[var(--color-sunk)]">
                    <UploadSimple size={18} className="text-[var(--color-tx-soft)]" />
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-tx-soft)]">
                  {aFile ? aFile.name : aPreviewUrl ? "Change photo" : "Choose a photo"}
                </span>
                <input
                  type="file"
                  accept={imageAccept}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setAFile(file);
                    if (file) setAPreviewUrl(URL.createObjectURL(file));
                  }}
                />
              </label>
            </div>
            <div>
              <label htmlFor="a-excerpt" className="p-label">Short summary</label>
              <textarea id="a-excerpt" required rows={2} value={aExcerpt} onChange={(e) => setAExcerpt(e.target.value)} placeholder="One or two sentences for the article list." className="p-input" />
            </div>
            <div>
              <label htmlFor="a-body" className="p-label">Article</label>
              <textarea
                id="a-body"
                required
                rows={9}
                value={aContent}
                onChange={(e) => setAContent(e.target.value)}
                placeholder="Leave an empty line between paragraphs."
                className="p-input leading-relaxed"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={aPublished} onChange={(e) => setAPublished(e.target.checked)} className="h-4 w-4 accent-[var(--color-dye)]" />
              Show it on the website
            </label>
            <button type="submit" disabled={aSaving} className="p-btn p-btn-primary w-full">
              {aSaving && <SpinnerGap size={16} className="animate-spin" />}
              {aSaving ? "Saving…" : editingArticleId ? "Save changes" : aPublished ? "Publish article" : "Save as draft"}
            </button>
          </form>

          <div className="h-fit space-y-3">
            {articles.length === 0 && <p className="text-sm text-[var(--color-tx-soft)]">No articles yet.</p>}
            {articles.map((art) => (
              <article
                key={art.id}
                className={`p-panel px-6 py-5 ${editingArticleId === art.id ? "ring-2 ring-[var(--color-dye)]" : ""}`}
              >
                <p className="text-xs text-[var(--color-tx-soft)]">
                  {art.category}, {formatDate(art.publishedAt)}
                  {!art.isPublished && <span className="ml-2 rounded-full bg-[var(--color-sunk)] px-2 py-0.5 font-medium text-[var(--color-tx)]">Draft</span>}
                </p>
                <h3 className="mt-1 text-[15px] font-semibold">{art.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--color-tx-soft)]">{art.excerpt}</p>
                <div className="mt-3 flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => handleEditArticle(art)} className="p-btn p-btn-quiet p-btn-sm">
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await toggleArticlePublishAction(art.id, !art.isPublished);
                      if (!res.success) {
                        onNotify(res.error || "That didn't work. Try again.", "error");
                        return;
                      }
                      onNotify(art.isPublished ? "Moved back to drafts." : "Published on the website.");
                      router.refresh();
                    }}
                    className="p-btn p-btn-ghost p-btn-sm"
                  >
                    {art.isPublished ? "Unpublish" : "Publish"}
                  </button>
                  {art.isPublished && (
                    <Link href={`/insights/${art.slug}`} target="_blank" className="p-btn p-btn-ghost p-btn-sm">
                      View
                      <ArrowSquareOut size={13} />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Delete “${art.title}”? This can't be undone.`)) return;
                      const res = await deleteArticleAction(art.id);
                      if (!res.success) {
                        onNotify(res.error || "The article wasn't deleted. Try again.", "error");
                        return;
                      }
                      onNotify("Article deleted.");
                      router.refresh();
                    }}
                    className="p-btn p-btn-ghost p-btn-sm ml-auto text-[var(--color-clay)]!"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
