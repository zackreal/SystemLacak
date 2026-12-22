"use client";

/**
 * "Database" demo: seluruh data hidup di browser pengunjung (localStorage).
 * Tidak ada server, jadi setiap pengunjung punya salinannya sendiri.
 */
import { useSyncExternalStore } from "react";
import seedJson from "./seed.json";

export interface DUser { id: string; email: string; name: string; role: string; companyName: string | null; status: string; createdAt: string; passwordHash?: string; mustChangePassword?: boolean }
export interface DProfile { id: string; userId: string; companyName: string; country: string; city: string | null; address: string | null; phone: string | null; contactPerson: string | null; taxId: string | null; createdAt: string }
export interface DMilestone { id: string; code: string; name: string; phase: string; sequence: number; isActive: boolean }
export interface DInquiry { id: string; referenceCode: string; productCategory: string; specificationDetail: string | null; packagingPreference: string | null; volume: string; destinationCountry: string; destinationPort: string | null; incotermPreference: string | null; companyName: string; contactName: string; businessEmail: string; phone: string; notes: string | null; status: string; lostReason: string | null; createdAt: string }
export interface DOrder { id: string; orderNo: string; clientId: string; blNumber: string | null; productCategory: string; cargoDescription: string; quantity: number; unit: string; cargoValue: number | null; currency: string; incoterm: string; originPort: string; destinationPort: string; destinationCountry: string; carrierName: string | null; etd: string | null; etaInitial: string; etaCurrent: string; atd: string | null; isDelayFlagged: boolean; inquiryId: string | null; actualArrivalDate: string | null; currentMilestoneId: string; riskLevel: string; internalReferenceUrl: string | null; status: string; cancelReason: string | null; createdAt: string }
export interface DLog { id: string; orderId: string; fromMilestoneId: string | null; toMilestoneId: string; locationNote: string | null; delayNote: string | null; etaSnapshot: string | null; reason: string | null; eventAt: string; visibleToClient: boolean; changedAt: string }
export interface DDocument { id: string; orderId: string; type: string; fileName: string; originalName: string; mimeType: string; sizeBytes: number; version: number; visibility: string; uploadedAt: string }
export interface DIssue { id: string; orderId: string; milestoneId: string | null; category: string; description: string; severity: string; status: string; resolvedAt: string | null; createdAt: string }
export interface DNotification { id: string; userId: string; orderId: string | null; type: string; title: string; message: string; isRead: boolean; createdAt: string }
export interface DGallery { id: string; title: string; category: string; location: string | null; caption: string; imageUrl: string; projectDate: string; isPublished: boolean; createdAt: string }
export interface DArticle { id: string; slug: string; title: string; category: string; excerpt: string; content: string; coverImageUrl: string | null; authorName: string; isPublished: boolean; publishedAt: string; createdAt: string }

export interface DemoState {
  users: DUser[]; profiles: DProfile[]; milestones: DMilestone[]; inquiries: DInquiry[]; orders: DOrder[]; logs: DLog[];
  documents: DDocument[]; issues: DIssue[]; gallery: DGallery[]; articles: DArticle[]; notifications: DNotification[];
  counters: Record<string, number>; sessionUserId: string | null;
}

const KEY = "bumi-charcoal-demo-v1";
const DAY = 86_400_000;
/** Titik waktu data contoh. Tanggal order digeser ke "sekarang" supaya demo tidak terlihat basi. */
const SEED_NOW = Date.parse("2026-11-21T10:00:00Z");

export const seedState: DemoState = { ...(seedJson as unknown as Omit<DemoState, "notifications" | "counters" | "sessionUserId">), notifications: [], counters: {}, sessionUserId: null };

function freshState(): DemoState {
  const s = structuredClone(seedState);
  const offset = Math.max(0, Math.floor((Date.now() - SEED_NOW) / DAY)) * DAY;
  const shift = <T extends object>(rows: T[], keys: (keyof T)[]) => {
    for (const r of rows) for (const k of keys) {
      const v = r[k];
      if (typeof v === "string") (r as Record<keyof T, unknown>)[k] = new Date(Date.parse(v) + offset).toISOString();
    }
  };
  shift(s.orders, ["etd", "etaInitial", "etaCurrent", "atd", "actualArrivalDate", "createdAt"]);
  shift(s.logs, ["eventAt", "changedAt", "etaSnapshot"]);
  shift(s.documents, ["uploadedAt"]);
  shift(s.issues, ["createdAt", "resolvedAt"]);
  shift(s.inquiries, ["createdAt"]);
  return s;
}

let state: DemoState | null = null;
const listeners = new Set<() => void>();

function read(): DemoState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return (state = JSON.parse(raw) as DemoState);
  } catch {
    // Penyimpanan diblokir atau rusak: pakai data contoh
  }
  state = freshState();
  persist();
  return state;
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Kuota penuh: perubahan tetap berlaku sampai halaman ditutup
  }
}

function emit() {
  listeners.forEach((l) => l());
}

export const getState = read;

/** Ubah data secara atomik: bila fn melempar error, tidak ada yang tersimpan. */
export function mutate<T>(fn: (draft: DemoState) => T): T {
  const draft = structuredClone(read());
  const result = fn(draft);
  state = draft;
  persist();
  emit();
  return result;
}

export function resetDemo() {
  const session = read().sessionUserId;
  state = freshState();
  if (state.users.some((u) => u.id === session)) state.sessionUserId = session;
  persist();
  emit();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = null;
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** null saat render statis dan hidrasi; data pengunjung setelahnya. */
export function useDemo(): DemoState | null {
  return useSyncExternalStore<DemoState | null>(subscribe, read, () => null);
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function currentUser(roles?: string[]): DUser | null {
  const s = read();
  const user = s.users.find((u) => u.id === s.sessionUserId);
  return user && (!roles || roles.includes(user.role)) ? user : null;
}

export function nextNumber(s: DemoState, prefix: "RFQ" | "BC"): string {
  const key = `${prefix}-${new Date().getUTCFullYear()}`;
  const codes = prefix === "RFQ" ? s.inquiries.map((i) => i.referenceCode) : s.orders.map((o) => o.orderNo);
  const max = codes.filter((c) => c.startsWith(`${key}-`)).reduce((m, c) => Math.max(m, Number.parseInt(c.slice(key.length + 1), 10) || 0), 0);
  const value = Math.max(max, s.counters[key] ?? 0) + 1;
  s.counters[key] = value;
  return `${key}-${String(value).padStart(3, "0")}`;
}

export function notify(s: DemoState, userIds: string[], n: { orderId?: string; type: string; title: string; message: string }) {
  for (const userId of userIds) {
    s.notifications.unshift({ id: newId("ntf"), userId, orderId: n.orderId ?? null, type: n.type, title: n.title, message: n.message, isRead: false, createdAt: new Date().toISOString() });
  }
}

export const userIdsByRole = (s: DemoState, role: string) => s.users.filter((u) => u.role === role && u.status === "active").map((u) => u.id);

export async function hashPassword(pw: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`bumi-demo:${pw}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
