import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ClientPortalView } from "@/components/client/client-portal-view";
import { getPrivateDocumentInfo } from "@/lib/private-documents";
import { productLabel } from "@/lib/domain/constants";

export const dynamic = "force-dynamic";

export default async function ClientPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "client") {
    redirect("/login");
  }

  const clientId = (session.user as { id: string }).id;

  // Strict Client ID Isolation (IDOR Defense)
  const [ordersRaw, milestonesRaw] = await Promise.all([
    prisma.order.findMany({
      where: { clientId },
      include: {
        currentMilestone: true,
        trackingLogs: {
          where: { visibleToClient: true },
          include: { toMilestone: true },
          orderBy: { eventAt: "desc" },
        },
        documents: {
          where: { visibility: "client" },
          orderBy: { uploadedAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.milestone.findMany({
      where: { isActive: true },
      orderBy: { sequence: "asc" },
    }),
  ]);

  // Serialize Date objects to ISO strings for client component
  const orders = await Promise.all(ordersRaw.map(async (o) => ({
    id: o.id,
    orderNo: o.orderNo,
    blNumber: o.blNumber,
    productCategory: productLabel(o.productCategory),
    cargoDescription: o.cargoDescription,
    quantity: o.quantity,
    unit: o.unit,
    incoterm: o.incoterm,
    originPort: o.originPort,
    destinationPort: o.destinationPort,
    destinationCountry: o.destinationCountry,
    carrierName: o.carrierName,
    etd: o.etd ? o.etd.toISOString() : null,
    etaInitial: o.etaInitial.toISOString(),
    etaCurrent: o.etaCurrent.toISOString(),
    actualArrivalDate: o.actualArrivalDate ? o.actualArrivalDate.toISOString() : null,
    status: o.status,
    atd: o.atd ? o.atd.toISOString() : null,
    // "Terlambat" untuk importir: ditandai Admin atau ETA mundur dari baseline (tanpa detail risiko internal)
    isDelayed: o.status === "active" && (o.isDelayFlagged || o.etaCurrent.getTime() > o.etaInitial.getTime() + 86_400_000),
    currentMilestone: {
      id: o.currentMilestone.id,
      code: o.currentMilestone.code,
      name: o.currentMilestone.name,
      phase: o.currentMilestone.phase,
      sequence: o.currentMilestone.sequence,
    },
    trackingLogs: o.trackingLogs.map((l) => ({
      id: l.id,
      locationNote: l.locationNote,
      delayNote: l.delayNote,
      eventAt: l.eventAt.toISOString(),
      toMilestone: {
        code: l.toMilestone.code,
        name: l.toMilestone.name,
        sequence: l.toMilestone.sequence,
      },
    })),
    documents: await Promise.all(o.documents.map(async (d) => {
      const fileInfo = await getPrivateDocumentInfo(d.storagePath);
      return {
        id: d.id,
        type: d.type,
        fileName: d.fileName,
        originalName: d.originalName,
        sizeBytes: fileInfo?.sizeBytes ?? d.sizeBytes,
        fileAvailable: Boolean(fileInfo),
        uploadedAt: d.uploadedAt.toISOString(),
      };
    })),
  })));

  const allMilestones = milestonesRaw.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    phase: m.phase,
    sequence: m.sequence,
  }));

  return <ClientPortalView orders={orders} allMilestones={allMilestones} />;
}
