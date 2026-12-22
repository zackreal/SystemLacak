"use server";

import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateTempPassword } from "@/lib/security/password";
import { recalcOrderRisk } from "@/lib/domain/risk";
import { nextNumber } from "@/lib/domain/sequence";
import { MILESTONE_CODES, normalizeIncoterm, normalizeProductLine, PRODUCT_LINES } from "@/lib/domain/constants";

// ---------------------------------------------------------------------------
// Tipe input
// ---------------------------------------------------------------------------

export interface CreateOrderInput {
  /** Diabaikan server: nomor order selalu dibuat otomatis (BC-YYYY-NNN). */
  orderNo?: string;
  clientId: string;
  inquiryId?: string;
  blNumber?: string;
  productCategory: string;
  cargoDescription: string;
  quantity: number;
  unit: string;
  cargoValue?: number;
  currency: string;
  incoterm: string;
  originPort: string;
  destinationPort: string;
  destinationCountry: string;
  carrierName?: string;
  etd?: string;
  etaInitial: string;
  internalReferenceUrl?: string;
}

export interface QuickUpdateInput {
  orderId: string;
  toMilestoneId: string;
  /** Waktu kejadian sebenarnya (ISO). Default: sekarang. */
  eventAt?: string;
  locationNote?: string;
  delayNote?: string;
  newEta?: string;
  newEtd?: string;
  blNumber?: string;
  carrierName?: string;
  isDelayFlagged?: boolean;
  reason?: string; // wajib bila melompat, mundur, atau mengoreksi order yang sudah tiba
  visibleToClient: boolean;
}

export interface AddIssueInput {
  orderId: string;
  milestoneId?: string;
  category: string;
  description: string;
  severity: "low" | "medium" | "high";
}

export interface CreateClientInput {
  email: string;
  name: string;
  companyName: string;
  country: string;
  city?: string;
  address?: string;
  phone?: string;
  taxId?: string;
}

type Role = "client" | "admin" | "owner";
type ActionFail = { success: false; error: string };

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

async function requireRole(roles: Role[]): Promise<{ id: string; role: Role } | null> {
  const session = await getServerSession(authOptions);
  const user = session?.user as { id?: string; role?: Role } | undefined;
  if (!user?.id || !user.role || !roles.includes(user.role)) return null;
  return { id: user.id, role: user.role };
}

const unauthorized = (): ActionFail => ({ success: false, error: "Unauthorized. You do not have access to this action." });

function revalidatePortals() {
  revalidatePath("/admin");
  revalidatePath("/owner");
  revalidatePath("/client");
}

function parseDate(value: string | undefined | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function trimOrNull(value: string | undefined | null, max = 500): string | null {
  const t = (value ?? "").trim();
  return t ? t.slice(0, max) : null;
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function notifyOwners(tx: Prisma.TransactionClient, data: { orderId?: string; title: string; message: string }) {
  const owners = await tx.user.findMany({ where: { role: "owner", status: "active" }, select: { id: true } });
  if (owners.length === 0) return;
  await tx.notification.createMany({
    data: owners.map((o) => ({ userId: o.id, orderId: data.orderId, type: "alert", title: data.title, message: data.message })),
  });
}

const ISSUE_CATEGORIES = ["delay", "quality", "documentation", "customs", "carrier"];
const ISSUE_SEVERITIES = ["low", "medium", "high"];
const INQUIRY_STATUSES = ["new", "reviewing", "need_information", "quotation_prepared", "quotation_sent", "negotiation", "won", "lost", "nurture"];

// ---------------------------------------------------------------------------
// 1. Buat order baru (Admin)
// ---------------------------------------------------------------------------

export async function createOrderAction(data: CreateOrderInput) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  const quantity = Number(data.quantity);
  const cargoValue = data.cargoValue === undefined || data.cargoValue === null || String(data.cargoValue) === "" ? null : Number(data.cargoValue);
  const etaInitial = parseDate(data.etaInitial);
  const etd = parseDate(data.etd);
  const destinationPort = trimOrNull(data.destinationPort, 160);
  const destinationCountry = trimOrNull(data.destinationCountry, 80);
  const cargoDescription = trimOrNull(data.cargoDescription, 600);
  const internalReferenceUrl = trimOrNull(data.internalReferenceUrl, 500);
  const productCategory = data.productCategory?.trim() ? PRODUCT_LINES[normalizeProductLine(data.productCategory)] : null;

  if (!Number.isFinite(quantity) || quantity <= 0) return { success: false, error: "Quantity must be greater than 0." };
  if (cargoValue !== null && (!Number.isFinite(cargoValue) || cargoValue < 0)) return { success: false, error: "Cargo value must be a positive number." };
  if (!etaInitial) return { success: false, error: "Initial ETA is required." };
  if (etd && etaInitial < etd) return { success: false, error: "Initial ETA cannot be earlier than ETD." };
  if (!destinationPort || !destinationCountry) return { success: false, error: "Destination port and country are required." };
  if (!cargoDescription) return { success: false, error: "Cargo description is required." };
  if (!productCategory) return { success: false, error: "Choose a briquette shape." };
  if (internalReferenceUrl && !isHttpsUrl(internalReferenceUrl)) return { success: false, error: "Carrier tracking URL must start with https://." };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const client = await tx.user.findFirst({ where: { id: data.clientId, role: "client", status: "active" }, select: { id: true } });
      if (!client) throw new Error("CLIENT_INVALID");

      let inquiry: { id: string; status: string; referenceCode: string } | null = null;
      if (data.inquiryId) {
        inquiry = await tx.inquiry.findUnique({ where: { id: data.inquiryId }, select: { id: true, status: true, referenceCode: true } });
        if (!inquiry) throw new Error("INQUIRY_INVALID");
      }

      const initialMilestone = await tx.milestone.findFirst({ where: { sequence: 1 } });
      if (!initialMilestone) throw new Error("MILESTONE_MISSING");

      const orderNo = await nextNumber(tx, "BC");
      const now = new Date();

      const order = await tx.order.create({
        data: {
          orderNo,
          clientId: client.id,
          inquiryId: inquiry?.id ?? null,
          blNumber: trimOrNull(data.blNumber, 60),
          productCategory,
          cargoDescription,
          quantity,
          unit: data.unit || "MT",
          cargoValue,
          currency: data.currency || "USD",
          incoterm: normalizeIncoterm(data.incoterm),
          originPort: trimOrNull(data.originPort, 160) ?? "Tanjung Emas, Semarang",
          destinationPort,
          destinationCountry,
          carrierName: trimOrNull(data.carrierName, 80),
          etd,
          etaInitial,
          etaCurrent: etaInitial,
          currentMilestoneId: initialMilestone.id,
          riskLevel: "green",
          internalReferenceUrl,
          status: "active",
          createdById: actor.id,
        },
      });

      await tx.orderTrackingLog.create({
        data: {
          orderId: order.id,
          toMilestoneId: initialMilestone.id,
          locationNote: "Order confirmed.",
          eventAt: now,
          visibleToClient: true,
          changedById: actor.id,
        },
      });

      // RFQ yang dikonversi menjadi order otomatis berstatus "won"
      if (inquiry && inquiry.status !== "won") {
        await tx.inquiry.update({ where: { id: inquiry.id }, data: { status: "won" } });
      }

      await tx.auditLog.create({
        data: {
          userId: actor.id,
          action: "CREATE_ORDER",
          entity: "order",
          entityId: order.id,
          details: JSON.stringify({ orderNo, clientId: client.id, inquiry: inquiry?.referenceCode ?? null }),
        },
      });

      await tx.notification.create({
        data: {
          userId: client.id,
          orderId: order.id,
          type: "milestone",
          title: `Order ${orderNo} confirmed`,
          message: "Your export order is now visible in the tracking portal.",
        },
      });

      return order;
    });

    revalidatePortals();
    return { success: true, orderId: result.id, orderNo: result.orderNo };
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "";
    if (code === "CLIENT_INVALID") return { success: false, error: "Selected importer account is not active." };
    if (code === "INQUIRY_INVALID") return { success: false, error: "Linked RFQ was not found." };
    if (code === "MILESTONE_MISSING") return { success: false, error: "Milestone configuration not found." };
    console.error("Error creating order:", err);
    return { success: false, error: "Failed to create order." };
  }
}

// ---------------------------------------------------------------------------
// 2. Quick Update (tahap, lokasi, ETA/ETD, flag terlambat, B/L, carrier)
// ---------------------------------------------------------------------------

export async function quickUpdateOrderAction(data: QuickUpdateInput) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  const now = new Date();
  const eventAt = data.eventAt ? parseDate(data.eventAt) : now;
  if (!eventAt) return { success: false, error: "Invalid event time." };
  if (eventAt.getTime() > now.getTime() + 3_600_000) return { success: false, error: "Event time cannot be in the future." };

  const newEta = data.newEta ? parseDate(data.newEta) : null;
  if (data.newEta && !newEta) return { success: false, error: "Invalid ETA." };
  const newEtd = data.newEtd ? parseDate(data.newEtd) : null;
  if (data.newEtd && !newEtd) return { success: false, error: "Invalid ETD." };
  const reason = trimOrNull(data.reason, 600);

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: data.orderId },
        include: { currentMilestone: true, trackingLogs: { orderBy: { eventAt: "desc" }, take: 1, select: { eventAt: true } } },
      });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status === "cancelled") throw new Error("ORDER_CANCELLED");

      const target = await tx.milestone.findUnique({ where: { id: data.toMilestoneId } });
      if (!target || !target.isActive) throw new Error("MILESTONE_NOT_FOUND");

      const lastEventAt = order.trackingLogs[0]?.eventAt;
      if (lastEventAt && eventAt < lastEventAt) throw new Error("EVENT_BEFORE_LAST");

      // Aturan transisi (BRL-02): maju satu tahap bebas; lompat/mundur wajib alasan.
      // Mengubah tahap order yang sudah tiba dianggap koreksi dan juga wajib alasan.
      const fromSeq = order.currentMilestone.sequence;
      const toSeq = target.sequence;
      const isBack = toSeq < fromSeq;
      const isSkip = toSeq > fromSeq + 1;
      const isCorrection = order.status === "arrived" && toSeq !== fromSeq;
      if ((isBack || isSkip || isCorrection) && !reason) throw new Error("REASON_REQUIRED");

      const isArrivedTarget = target.code === MILESTONE_CODES.ARRIVED;
      const onBoard = await tx.milestone.findUnique({ where: { code: MILESTONE_CODES.ON_BOARD }, select: { sequence: true } });
      const onBoardSeq = onBoard?.sequence ?? Number.POSITIVE_INFINITY;

      // ATD: dicatat saat pertama kali mencapai On Board; dihapus bila tahap dimundurkan sebelum On Board
      let atd = order.atd;
      if (toSeq >= onBoardSeq && !atd) atd = eventAt;
      if (toSeq < onBoardSeq) atd = null;

      const before = {
        milestone: order.currentMilestone.code,
        etaCurrent: order.etaCurrent.toISOString(),
        etd: order.etd?.toISOString() ?? null,
        isDelayFlagged: order.isDelayFlagged,
        blNumber: order.blNumber,
        carrierName: order.carrierName,
      };

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          currentMilestoneId: target.id,
          etaCurrent: newEta ?? order.etaCurrent,
          etd: newEtd ?? order.etd,
          atd,
          blNumber: data.blNumber !== undefined ? trimOrNull(data.blNumber, 60) : order.blNumber,
          carrierName: data.carrierName !== undefined ? trimOrNull(data.carrierName, 80) : order.carrierName,
          isDelayFlagged: data.isDelayFlagged ?? order.isDelayFlagged,
          actualArrivalDate: isArrivedTarget ? (order.actualArrivalDate && fromSeq === toSeq ? order.actualArrivalDate : eventAt) : null,
          status: isArrivedTarget ? "arrived" : "active",
        },
      });

      await tx.orderTrackingLog.create({
        data: {
          orderId: order.id,
          fromMilestoneId: order.currentMilestoneId,
          toMilestoneId: target.id,
          locationNote: trimOrNull(data.locationNote, 300),
          delayNote: trimOrNull(data.delayNote, 300),
          etaSnapshot: newEta,
          reason,
          eventAt,
          visibleToClient: Boolean(data.visibleToClient),
          changedById: actor.id,
        },
      });

      const riskLevel = await recalcOrderRisk(tx, order.id);

      await tx.auditLog.create({
        data: {
          userId: actor.id,
          action: "UPDATE_MILESTONE",
          entity: "order",
          entityId: order.id,
          details: JSON.stringify({
            orderNo: order.orderNo,
            before,
            after: {
              milestone: target.code,
              etaCurrent: updated.etaCurrent.toISOString(),
              etd: updated.etd?.toISOString() ?? null,
              isDelayFlagged: updated.isDelayFlagged,
              blNumber: updated.blNumber,
              carrierName: updated.carrierName,
            },
            eventAt: eventAt.toISOString(),
            kind: isCorrection ? "correction" : isBack ? "back" : isSkip ? "skip" : toSeq === fromSeq ? "stay" : "next",
            riskLevel,
          }),
        },
      });

      if (data.visibleToClient) {
        await tx.notification.create({
          data: {
            userId: order.clientId,
            orderId: order.id,
            type: "milestone",
            title: `Order ${order.orderNo}: ${target.name}`,
            message: trimOrNull(data.locationNote, 300) ?? `Shipment progressed to ${target.name}.`,
          },
        });
      }

      if (isBack || isCorrection) {
        await notifyOwners(tx, {
          orderId: order.id,
          title: `Milestone correction: ${order.orderNo}`,
          message: `${order.currentMilestone.name} → ${target.name}. Reason: ${reason}`,
        });
      }
    });

    revalidatePortals();
    return { success: true };
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "";
    const messages: Record<string, string> = {
      ORDER_NOT_FOUND: "Order not found.",
      ORDER_CANCELLED: "This order is cancelled and cannot be updated.",
      MILESTONE_NOT_FOUND: "Target milestone not found.",
      EVENT_BEFORE_LAST: "Event time cannot be earlier than the previous update for this order.",
      REASON_REQUIRED: "A justification reason is required when skipping, backtracking, or correcting an arrived order.",
    };
    if (messages[code]) return { success: false, error: messages[code] };
    console.error("Error updating milestone:", err);
    return { success: false, error: "Failed to update milestone." };
  }
}

// ---------------------------------------------------------------------------
// 3. Catat kendala operasional
// ---------------------------------------------------------------------------

export async function addOrderIssueAction(data: AddIssueInput) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  const description = trimOrNull(data.description, 1000);
  if (!description || description.length < 5) return { success: false, error: "Please describe the issue (min. 5 characters)." };
  if (!ISSUE_CATEGORIES.includes(data.category)) return { success: false, error: "Invalid issue category." };
  if (!ISSUE_SEVERITIES.includes(data.severity)) return { success: false, error: "Invalid severity." };

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: data.orderId }, select: { id: true, orderNo: true, status: true } });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status === "cancelled") throw new Error("ORDER_CANCELLED");

      const issue = await tx.issue.create({
        data: {
          orderId: order.id,
          milestoneId: data.milestoneId || null,
          category: data.category,
          description,
          severity: data.severity,
          status: "open",
          reportedById: actor.id,
        },
      });

      // Risiko dihitung ulang dari semua issue terbuka: issue medium tidak pernah menurunkan order merah
      await recalcOrderRisk(tx, order.id);

      await tx.auditLog.create({
        data: { userId: actor.id, action: "CREATE_ISSUE", entity: "issue", entityId: issue.id, details: JSON.stringify({ orderNo: order.orderNo, severity: data.severity, category: data.category }) },
      });

      await notifyOwners(tx, {
        orderId: order.id,
        title: `${data.severity.toUpperCase()} issue logged: ${order.orderNo}`,
        message: `${data.category}: ${description}`,
      });
    });

    revalidatePath("/admin");
    revalidatePath("/owner");
    return { success: true };
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "";
    if (code === "ORDER_NOT_FOUND") return { success: false, error: "Order not found." };
    if (code === "ORDER_CANCELLED") return { success: false, error: "This order is cancelled." };
    console.error("Error adding issue:", err);
    return { success: false, error: "Failed to log operational issue." };
  }
}

// ---------------------------------------------------------------------------
// 4. Status RFQ (Admin)
// ---------------------------------------------------------------------------

export async function updateInquiryStatusAction(inquiryId: string, status: string, lostReason?: string) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  if (!inquiryId?.trim() || !INQUIRY_STATUSES.includes(status)) {
    return { success: false, error: "Invalid inquiry or status." };
  }
  const reason = trimOrNull(lostReason, 500);
  if (status === "lost" && !reason) {
    return { success: false, error: "A lost reason is required." };
  }

  try {
    const before = await prisma.inquiry.findUnique({ where: { id: inquiryId }, select: { status: true, referenceCode: true } });
    if (!before) return { success: false, error: "Inquiry not found." };

    await prisma.$transaction([
      prisma.inquiry.update({
        where: { id: inquiryId },
        // Catatan pembeli (notes) tidak pernah ditimpa; alasan kalah disimpan terpisah
        data: { status, lostReason: status === "lost" ? reason : null },
      }),
      prisma.auditLog.create({
        data: {
          userId: actor.id,
          action: "UPDATE_INQUIRY_STATUS",
          entity: "inquiry",
          entityId: inquiryId,
          details: JSON.stringify({ referenceCode: before.referenceCode, from: before.status, to: status, lostReason: reason }),
        },
      }),
    ]);

    revalidatePath("/admin");
    revalidatePath("/owner");
    return { success: true };
  } catch (err: unknown) {
    console.error("Error updating inquiry status:", err);
    return { success: false, error: "Failed to update inquiry status." };
  }
}

// ---------------------------------------------------------------------------
// 5. Tandai kendala selesai (Admin; Owner sementara diizinkan — [TBC] FR-O06)
// ---------------------------------------------------------------------------

export async function resolveOrderIssueAction(issueId: string) {
  const actor = await requireRole(["admin", "owner"]);
  if (!actor) return unauthorized();

  try {
    await prisma.$transaction(async (tx) => {
      const issue = await tx.issue.findUnique({ where: { id: issueId }, select: { id: true, orderId: true, status: true } });
      if (!issue) throw new Error("ISSUE_NOT_FOUND");
      if (issue.status !== "open") throw new Error("ISSUE_ALREADY_RESOLVED");

      await tx.issue.update({ where: { id: issueId }, data: { status: "resolved", resolvedAt: new Date() } });
      const riskLevel = await recalcOrderRisk(tx, issue.orderId);

      await tx.auditLog.create({
        data: { userId: actor.id, action: "RESOLVE_ISSUE", entity: "issue", entityId: issueId, details: JSON.stringify({ orderId: issue.orderId, riskLevel, by: actor.role }) },
      });
    });

    revalidatePath("/admin");
    revalidatePath("/owner");
    return { success: true };
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "";
    if (code === "ISSUE_NOT_FOUND") return { success: false, error: "Issue not found." };
    if (code === "ISSUE_ALREADY_RESOLVED") return { success: false, error: "This issue is already resolved." };
    console.error("Error resolving issue:", err);
    return { success: false, error: "Failed to resolve issue." };
  }
}

// ---------------------------------------------------------------------------
// 6. Batalkan order (soft cancel, BRL-15)
// ---------------------------------------------------------------------------

export async function cancelOrderAction(orderId: string, reason: string) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  const why = trimOrNull(reason, 500);
  if (!why || why.length < 10) return { success: false, error: "Please provide a cancellation reason (min. 10 characters)." };

  try {
    await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: orderId }, select: { id: true, orderNo: true, status: true, clientId: true } });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      if (order.status !== "active") throw new Error("ORDER_NOT_ACTIVE");

      await tx.order.update({ where: { id: order.id }, data: { status: "cancelled", cancelReason: why } });
      await tx.auditLog.create({
        data: { userId: actor.id, action: "CANCEL_ORDER", entity: "order", entityId: order.id, details: JSON.stringify({ orderNo: order.orderNo, reason: why }) },
      });
      await notifyOwners(tx, { orderId: order.id, title: `Order cancelled: ${order.orderNo}`, message: why });
    });

    revalidatePortals();
    return { success: true };
  } catch (err: unknown) {
    const code = err instanceof Error ? err.message : "";
    if (code === "ORDER_NOT_FOUND") return { success: false, error: "Order not found." };
    if (code === "ORDER_NOT_ACTIVE") return { success: false, error: "Only active orders can be cancelled." };
    console.error("Error cancelling order:", err);
    return { success: false, error: "Failed to cancel order." };
  }
}

// ---------------------------------------------------------------------------
// 7. Buat akun importir (Admin) — password sementara dibuat server
// ---------------------------------------------------------------------------

export async function createClientAccountAction(data: CreateClientInput) {
  const actor = await requireRole(["admin"]);
  if (!actor) return unauthorized();

  const email = (data.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return { success: false, error: "Valid business email is required." };
  }
  const name = trimOrNull(data.name, 120);
  const companyName = trimOrNull(data.companyName, 160);
  const country = trimOrNull(data.country, 80);
  if (!name || !companyName || !country) {
    return { success: false, error: "Contact name, company name, and country are required." };
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return { success: false, error: "An account with this email already exists." };
    }

    // Password sementara dibuat server, ditampilkan sekali ke Admin, dan wajib diganti saat login pertama
    const tempPassword = generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, 10);

    const createdUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          password: passwordHash,
          name,
          role: "client",
          companyName,
          status: "active",
          mustChangePassword: true,
          clientProfile: {
            create: {
              companyName,
              country,
              city: trimOrNull(data.city, 80),
              address: trimOrNull(data.address, 300),
              phone: trimOrNull(data.phone, 40),
              contactPerson: name,
              taxId: trimOrNull(data.taxId, 60),
            },
          },
        },
      });
      await tx.auditLog.create({
        data: { userId: actor.id, action: "CREATE_CLIENT", entity: "user", entityId: user.id, details: JSON.stringify({ email, companyName, country }) },
      });
      return user;
    });

    revalidatePath("/admin");
    return {
      success: true,
      client: { id: createdUser.id, name: createdUser.name, companyName: createdUser.companyName, email: createdUser.email },
      tempPassword,
    };
  } catch (err: unknown) {
    console.error("Error creating client account:", err);
    return { success: false, error: "Failed to register importer account." };
  }
}

// ---------------------------------------------------------------------------
// 8. Catat ekspor laporan ke audit
// ---------------------------------------------------------------------------

export async function recordExportReportAuditAction(reportType: string, rowCount: number) {
  const actor = await requireRole(["admin", "owner"]);
  if (!actor) return { success: false };

  try {
    await prisma.auditLog.create({
      data: {
        userId: actor.id,
        action: "EXPORT_REPORT",
        entity: "order",
        entityId: "portfolio",
        details: JSON.stringify({ reportType: String(reportType).slice(0, 60), rowCount: Number(rowCount) || 0 }),
      },
    });
    return { success: true };
  } catch {
    return { success: false };
  }
}
