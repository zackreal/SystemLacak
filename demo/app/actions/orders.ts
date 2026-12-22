"use client";

/** Versi demo dari server action aslinya: aturan bisnis sama, data di browser. */
import { computeRisk } from "@/lib/domain/risk";
import { MILESTONE_CODES, normalizeIncoterm, normalizeProductLine, PRODUCT_LINES } from "@/lib/domain/constants";
import { currentUser, getState, hashPassword, mutate, newId, nextNumber, notify, userIdsByRole, type DemoState } from "@/lib/demo/store";

export interface CreateOrderInput {
  orderNo?: string; clientId: string; inquiryId?: string; blNumber?: string; productCategory: string; cargoDescription: string;
  quantity: number; unit: string; cargoValue?: number; currency: string; incoterm: string; originPort: string; destinationPort: string;
  destinationCountry: string; carrierName?: string; etd?: string; etaInitial: string; internalReferenceUrl?: string;
}
export interface QuickUpdateInput {
  orderId: string; toMilestoneId: string; eventAt?: string; locationNote?: string; delayNote?: string; newEta?: string; newEtd?: string;
  blNumber?: string; carrierName?: string; isDelayFlagged?: boolean; reason?: string; visibleToClient: boolean;
}
export interface AddIssueInput { orderId: string; milestoneId?: string; category: string; description: string; severity: "low" | "medium" | "high" }
export interface CreateClientInput { email: string; name: string; companyName: string; country: string; city?: string; address?: string; phone?: string; taxId?: string }

type Result = { success: boolean; error?: string };
const fail = (error: string) => ({ success: false as const, error });
const UNAUTHORIZED = "Unauthorized. You do not have access to this action.";
const clean = (v: string | undefined | null, max = 500) => (v ?? "").trim().slice(0, max) || null;
const toDate = (v?: string | null) => { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d; };

class DemoError extends Error {}

/** Jalankan perubahan; DemoError menjadi pesan untuk pengguna dan tidak ada data yang tersimpan. */
function run<T extends object>(fn: (s: DemoState) => T): ({ success: true } & T) | { success: false; error: string } {
  try {
    return { success: true, ...mutate(fn) };
  } catch (err) {
    if (err instanceof DemoError) return fail(err.message);
    console.error(err);
    return fail("Something went wrong. Try again.");
  }
}

function recalcRisk(s: DemoState, orderId: string) {
  const o = s.orders.find((x) => x.id === orderId)!;
  o.riskLevel = computeRisk({
    etaInitial: new Date(o.etaInitial), etaCurrent: new Date(o.etaCurrent), isDelayFlagged: o.isDelayFlagged,
    openIssueSeverities: s.issues.filter((i) => i.orderId === orderId && i.status === "open").map((i) => i.severity),
  });
}

export async function createOrderAction(data: CreateOrderInput) {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const quantity = Number(data.quantity);
  const cargoValue = data.cargoValue === undefined || String(data.cargoValue) === "" ? null : Number(data.cargoValue);
  const eta = toDate(data.etaInitial);
  const etd = toDate(data.etd);
  const port = clean(data.destinationPort, 160);
  const country = clean(data.destinationCountry, 80);
  const cargo = clean(data.cargoDescription, 600);
  const url = clean(data.internalReferenceUrl);
  if (!Number.isFinite(quantity) || quantity <= 0) return fail("Quantity must be greater than 0.");
  if (cargoValue !== null && (!Number.isFinite(cargoValue) || cargoValue < 0)) return fail("Cargo value must be a positive number.");
  if (!eta) return fail("Initial ETA is required.");
  if (etd && eta < etd) return fail("Initial ETA cannot be earlier than ETD.");
  if (!port || !country) return fail("Destination port and country are required.");
  if (!cargo) return fail("Cargo description is required.");
  if (url && !url.startsWith("https://")) return fail("Carrier tracking URL must start with https://.");

  return run((s) => {
    if (!s.users.some((u) => u.id === data.clientId && u.role === "client")) throw new DemoError("Selected importer account is not active.");
    const inquiry = data.inquiryId ? s.inquiries.find((i) => i.id === data.inquiryId) : undefined;
    if (data.inquiryId && !inquiry) throw new DemoError("Linked RFQ was not found.");
    const first = s.milestones.find((m) => m.sequence === 1)!;
    const now = new Date().toISOString();
    const orderNo = nextNumber(s, "BC");
    const id = newId("order");
    s.orders.unshift({
      id, orderNo, clientId: data.clientId, inquiryId: inquiry?.id ?? null, blNumber: clean(data.blNumber, 60),
      productCategory: PRODUCT_LINES[normalizeProductLine(data.productCategory)], cargoDescription: cargo, quantity, unit: data.unit || "MT",
      cargoValue, currency: data.currency || "USD", incoterm: normalizeIncoterm(data.incoterm),
      originPort: clean(data.originPort, 160) ?? "Tanjung Emas, Semarang", destinationPort: port, destinationCountry: country,
      carrierName: clean(data.carrierName, 80), etd: etd?.toISOString() ?? null, etaInitial: eta.toISOString(), etaCurrent: eta.toISOString(),
      atd: null, isDelayFlagged: false, actualArrivalDate: null, currentMilestoneId: first.id, riskLevel: "green",
      internalReferenceUrl: url, status: "active", cancelReason: null, createdAt: now,
    });
    s.logs.unshift({ id: newId("log"), orderId: id, fromMilestoneId: null, toMilestoneId: first.id, locationNote: "Order confirmed.", delayNote: null, etaSnapshot: null, reason: null, eventAt: now, visibleToClient: true, changedAt: now });
    if (inquiry) inquiry.status = "won";
    notify(s, [data.clientId], { orderId: id, type: "milestone", title: `Order ${orderNo} confirmed`, message: "Your export order is now visible in the tracking portal." });
    return { orderId: id, orderNo };
  });
}

export async function quickUpdateOrderAction(data: QuickUpdateInput): Promise<Result> {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const now = new Date();
  const eventAt = data.eventAt ? toDate(data.eventAt) : now;
  if (!eventAt) return fail("Invalid event time.");
  if (eventAt.getTime() > now.getTime() + 3_600_000) return fail("Event time cannot be in the future.");
  const newEta = toDate(data.newEta);
  const newEtd = toDate(data.newEtd);
  const reason = clean(data.reason, 600);

  return run((s) => {
    const o = s.orders.find((x) => x.id === data.orderId);
    if (!o) throw new DemoError("Order not found.");
    if (o.status === "cancelled") throw new DemoError("This order is cancelled and cannot be updated.");
    const target = s.milestones.find((m) => m.id === data.toMilestoneId);
    const from = s.milestones.find((m) => m.id === o.currentMilestoneId)!;
    if (!target) throw new DemoError("Target milestone not found.");
    const last = Math.max(0, ...s.logs.filter((l) => l.orderId === o.id).map((l) => Date.parse(l.eventAt)));
    if (eventAt.getTime() < last) throw new DemoError("Event time cannot be earlier than the previous update for this order.");

    const isBack = target.sequence < from.sequence;
    const isSkip = target.sequence > from.sequence + 1;
    const isCorrection = o.status === "arrived" && target.sequence !== from.sequence;
    if ((isBack || isSkip || isCorrection) && !reason) throw new DemoError("A justification reason is required when skipping, backtracking, or correcting an arrived order.");

    const arrived = target.code === MILESTONE_CODES.ARRIVED;
    const onBoard = s.milestones.find((m) => m.code === MILESTONE_CODES.ON_BOARD)!.sequence;
    if (target.sequence < onBoard) o.atd = null;
    else if (!o.atd) o.atd = eventAt.toISOString();
    if (!arrived) o.actualArrivalDate = null;
    else if (!o.actualArrivalDate || from.id !== target.id) o.actualArrivalDate = eventAt.toISOString();
    o.status = arrived ? "arrived" : "active";
    o.currentMilestoneId = target.id;
    if (newEta) o.etaCurrent = newEta.toISOString();
    if (newEtd) o.etd = newEtd.toISOString();
    if (data.blNumber !== undefined) o.blNumber = clean(data.blNumber, 60);
    if (data.carrierName !== undefined) o.carrierName = clean(data.carrierName, 80);
    o.isDelayFlagged = data.isDelayFlagged ?? o.isDelayFlagged;

    s.logs.unshift({
      id: newId("log"), orderId: o.id, fromMilestoneId: from.id, toMilestoneId: target.id, locationNote: clean(data.locationNote, 300),
      delayNote: clean(data.delayNote, 300), etaSnapshot: newEta?.toISOString() ?? null, reason, eventAt: eventAt.toISOString(),
      visibleToClient: Boolean(data.visibleToClient), changedAt: now.toISOString(),
    });
    recalcRisk(s, o.id);
    if (data.visibleToClient) notify(s, [o.clientId], { orderId: o.id, type: "milestone", title: `Order ${o.orderNo}: ${target.name}`, message: clean(data.locationNote, 300) ?? `Shipment progressed to ${target.name}.` });
    if (isBack || isCorrection) notify(s, userIdsByRole(s, "owner"), { orderId: o.id, type: "alert", title: `Milestone correction: ${o.orderNo}`, message: `${from.name} → ${target.name}. Reason: ${reason}` });
    return {};
  });
}

export async function addOrderIssueAction(data: AddIssueInput): Promise<Result> {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const description = clean(data.description, 1000);
  if (!description || description.length < 5) return fail("Please describe the issue (min. 5 characters).");
  return run((s) => {
    const o = s.orders.find((x) => x.id === data.orderId);
    if (!o) throw new DemoError("Order not found.");
    if (o.status === "cancelled") throw new DemoError("This order is cancelled.");
    s.issues.unshift({ id: newId("issue"), orderId: o.id, milestoneId: data.milestoneId || null, category: data.category, description, severity: data.severity, status: "open", resolvedAt: null, createdAt: new Date().toISOString() });
    recalcRisk(s, o.id);
    notify(s, userIdsByRole(s, "owner"), { orderId: o.id, type: "alert", title: `${data.severity.toUpperCase()} issue logged: ${o.orderNo}`, message: `${data.category}: ${description}` });
    return {};
  });
}

export async function resolveOrderIssueAction(issueId: string): Promise<Result> {
  if (!currentUser(["admin", "owner"])) return fail(UNAUTHORIZED);
  return run((s) => {
    const issue = s.issues.find((i) => i.id === issueId);
    if (!issue) throw new DemoError("Issue not found.");
    if (issue.status !== "open") throw new DemoError("This issue is already resolved.");
    issue.status = "resolved";
    issue.resolvedAt = new Date().toISOString();
    recalcRisk(s, issue.orderId);
    return {};
  });
}

export async function updateInquiryStatusAction(inquiryId: string, status: string, lostReason?: string): Promise<Result> {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const reason = clean(lostReason);
  if (status === "lost" && !reason) return fail("A lost reason is required.");
  return run((s) => {
    const inq = s.inquiries.find((i) => i.id === inquiryId);
    if (!inq) throw new DemoError("Inquiry not found.");
    inq.status = status;
    inq.lostReason = status === "lost" ? reason : null;
    return {};
  });
}

export async function cancelOrderAction(orderId: string, reason: string): Promise<Result> {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const why = clean(reason);
  if (!why || why.length < 10) return fail("Please provide a cancellation reason (min. 10 characters).");
  return run((s) => {
    const o = s.orders.find((x) => x.id === orderId);
    if (!o) throw new DemoError("Order not found.");
    if (o.status !== "active") throw new DemoError("Only active orders can be cancelled.");
    o.status = "cancelled";
    o.cancelReason = why;
    notify(s, userIdsByRole(s, "owner"), { orderId: o.id, type: "alert", title: `Order cancelled: ${o.orderNo}`, message: why });
    return {};
  });
}

export async function createClientAccountAction(data: CreateClientInput) {
  if (!currentUser(["admin"])) return fail(UNAUTHORIZED);
  const email = data.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Valid business email is required.");
  const name = clean(data.name, 120);
  const companyName = clean(data.companyName, 160);
  const country = clean(data.country, 80);
  if (!name || !companyName || !country) return fail("Contact name, company name, and country are required.");
  if (getState().users.some((u) => u.email === email)) return fail("An account with this email already exists.");
  const tempPassword = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"[b % 56]).join("");
  const passwordHash = await hashPassword(tempPassword);
  const res = run((s) => {
    const id = newId("user");
    const createdAt = new Date().toISOString();
    s.users.push({ id, email, name, role: "client", companyName, status: "active", createdAt, passwordHash, mustChangePassword: true });
    s.profiles.push({ id: newId("profile"), userId: id, companyName, country, city: clean(data.city, 80), address: clean(data.address, 300), phone: clean(data.phone, 40), contactPerson: name, taxId: clean(data.taxId, 60), createdAt });
    return { client: { id, name, companyName, email } };
  });
  return res.success ? { ...res, tempPassword } : res;
}

export async function recordExportReportAuditAction(reportType: string, rowCount: number) {
  void reportType;
  void rowCount;
  return { success: true };
}
