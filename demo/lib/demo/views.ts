/** Menyusun data demo menjadi props yang sama dengan halaman server aslinya. */
import { productLabel } from "@/lib/domain/constants";
import type { DemoState, DOrder } from "./store";

const byDate = <T,>(rows: T[], key: (r: T) => string) => [...rows].sort((a, b) => Date.parse(key(b)) - Date.parse(key(a)));

function parts(s: DemoState, o: DOrder) {
  const milestone = (id: string) => s.milestones.find((m) => m.id === id)!;
  const client = s.users.find((u) => u.id === o.clientId)!;
  return {
    order: { ...o, productCategory: productLabel(o.productCategory), currentMilestone: milestone(o.currentMilestoneId), client: { id: client.id, name: client.name, companyName: client.companyName } },
    trackingLogs: byDate(s.logs.filter((l) => l.orderId === o.id), (l) => l.eventAt).map((l) => ({ ...l, toMilestone: milestone(l.toMilestoneId) })),
    documents: byDate(s.documents.filter((d) => d.orderId === o.id), (d) => d.uploadedAt),
    issues: byDate(s.issues.filter((i) => i.orderId === o.id), (i) => i.createdAt),
  };
}

export const milestonesOf = (s: DemoState) => s.milestones.filter((m) => m.isActive);

export function staffOrders(s: DemoState) {
  return byDate(s.orders, (o) => o.createdAt).map((o) => {
    const p = parts(s, o);
    return { ...p.order, trackingLogs: p.trackingLogs, documents: p.documents, issues: p.issues, latestLog: p.trackingLogs[0] ?? null, openIssuesCount: p.issues.filter((i) => i.status === "open").length };
  });
}

/** Seperti halaman aslinya: tanpa nilai kargo, tautan carrier, alasan internal, atau dokumen internal. */
export function clientOrders(s: DemoState, clientId: string) {
  return byDate(s.orders.filter((o) => o.clientId === clientId), (o) => o.createdAt).map((o) => {
    const p = parts(s, o);
    const { cargoValue, internalReferenceUrl, riskLevel, client, ...visible } = p.order;
    void cargoValue; void internalReferenceUrl; void riskLevel; void client;
    return {
      ...visible,
      isDelayed: o.status === "active" && (o.isDelayFlagged || Date.parse(o.etaCurrent) > Date.parse(o.etaInitial) + 86_400_000),
      trackingLogs: p.trackingLogs.filter((l) => l.visibleToClient).map(({ id, locationNote, delayNote, eventAt, toMilestone }) => ({ id, locationNote, delayNote, eventAt, toMilestone })),
      documents: p.documents.filter((d) => d.visibility === "client").map((d) => ({ ...d, fileAvailable: true })),
    };
  });
}

export function adminClients(s: DemoState) {
  return byDate(s.users.filter((u) => u.role === "client" && u.status === "active"), (u) => u.createdAt).map((u) => {
    const p = s.profiles.find((x) => x.userId === u.id);
    return { id: u.id, name: u.name, email: u.email, companyName: u.companyName, country: p?.country ?? "International", city: p?.city ?? null, phone: p?.phone ?? null, taxId: p?.taxId ?? null, orderCount: s.orders.filter((o) => o.clientId === u.id).length, createdAt: u.createdAt };
  });
}

export const adminInquiries = (s: DemoState) =>
  byDate(s.inquiries, (i) => i.createdAt).map((i) => ({ ...i, productCategory: productLabel(i.productCategory), orderCount: s.orders.filter((o) => o.inquiryId === i.id).length }));

export const publicGallery = (s: DemoState) => byDate(s.gallery.filter((g) => g.isPublished), (g) => g.projectDate);
export const publicArticles = (s: DemoState) => byDate(s.articles.filter((a) => a.isPublished), (a) => a.publishedAt);
