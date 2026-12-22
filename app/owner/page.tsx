import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OwnerDashboardView } from "@/components/owner/owner-dashboard-view";
import { productLabel } from "@/lib/domain/constants";

export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "owner") {
    redirect("/login");
  }

  const [ordersRaw, milestonesRaw, inquiriesRaw] = await Promise.all([
    prisma.order.findMany({
      include: {
        client: { select: { id: true, name: true, companyName: true } },
        currentMilestone: true,
        trackingLogs: {
          include: {
            toMilestone: {
              select: { code: true, name: true, sequence: true },
            },
          },
          orderBy: { eventAt: "desc" },
        },
        documents: { orderBy: { uploadedAt: "desc" } },
        issues: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.milestone.findMany({
      where: { isActive: true },
      orderBy: { sequence: "asc" },
    }),
    prisma.inquiry.findMany({
      select: { id: true, status: true, destinationCountry: true },
    }),
  ]);

  // Aggregate: total cargo value for active orders
  const totalCargoValueActive = ordersRaw
    .filter((o) => o.status === "active")
    .reduce((sum, o) => sum + (o.cargoValue ?? 0), 0);

  // On-time delivery: arrived orders where actualArrivalDate <= etaInitial
  const arrivedOrders = ordersRaw.filter(
    (o) => o.status === "arrived" && o.actualArrivalDate
  );
  const onTimeCount = arrivedOrders.filter(
    (o) => o.actualArrivalDate! <= o.etaInitial
  ).length;

  // Serialize Date objects to ISO strings for client component
  const orders = ordersRaw.map((o) => ({
    id: o.id,
    orderNo: o.orderNo,
    blNumber: o.blNumber,
    productCategory: productLabel(o.productCategory),
    cargoDescription: o.cargoDescription,
    quantity: o.quantity,
    unit: o.unit,
    cargoValue: o.cargoValue,
    currency: o.currency,
    incoterm: o.incoterm,
    originPort: o.originPort,
    destinationPort: o.destinationPort,
    destinationCountry: o.destinationCountry,
    carrierName: o.carrierName,
    etd: o.etd ? o.etd.toISOString() : null,
    etaInitial: o.etaInitial.toISOString(),
    etaCurrent: o.etaCurrent.toISOString(),
    actualArrivalDate: o.actualArrivalDate
      ? o.actualArrivalDate.toISOString()
      : null,
    riskLevel: o.riskLevel,
    isDelayFlagged: o.isDelayFlagged,
    atd: o.atd ? o.atd.toISOString() : null,
    internalReferenceUrl: o.internalReferenceUrl,
    status: o.status,
    currentMilestone: {
      id: o.currentMilestone.id,
      code: o.currentMilestone.code,
      name: o.currentMilestone.name,
      phase: o.currentMilestone.phase,
      sequence: o.currentMilestone.sequence,
    },
    client: {
      id: o.client.id,
      name: o.client.name,
      companyName: o.client.companyName,
    },
    trackingLogs: o.trackingLogs.map((l) => ({
      id: l.id,
      locationNote: l.locationNote,
      delayNote: l.delayNote,
      reason: l.reason,
      visibleToClient: l.visibleToClient,
      changedAt: l.changedAt.toISOString(),
      eventAt: l.eventAt.toISOString(),
      toMilestone: {
        code: l.toMilestone.code,
        name: l.toMilestone.name,
        sequence: l.toMilestone.sequence,
      },
    })),
    documents: o.documents.map((d) => ({
      id: d.id,
      type: d.type,
      fileName: d.fileName,
      originalName: d.originalName,
      sizeBytes: d.sizeBytes,
      visibility: d.visibility,
      uploadedAt: d.uploadedAt.toISOString(),
    })),
    issues: o.issues.map((i) => ({
      id: i.id,
      category: i.category,
      description: i.description,
      severity: i.severity,
      status: i.status,
      createdAt: i.createdAt.toISOString(),
    })),
  }));

  const allMilestones = milestonesRaw.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    phase: m.phase,
    sequence: m.sequence,
  }));

  const inquirySummary = {
    total: inquiriesRaw.length,
    won: inquiriesRaw.filter((i) => i.status === "won").length,
    lost: inquiriesRaw.filter((i) => i.status === "lost").length,
    open: inquiriesRaw.filter((i) => i.status !== "won" && i.status !== "lost").length,
  };

  return (
    <OwnerDashboardView
      orders={orders}
      allMilestones={allMilestones}
      totalCargoValueActive={totalCargoValueActive}
      onTimeCount={onTimeCount}
      totalArrivedCount={arrivedOrders.length}
      inquirySummary={inquirySummary}
    />
  );
}
