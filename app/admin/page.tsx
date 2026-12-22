import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminWorkspaceView } from "@/components/admin/admin-workspace-view";
import { productLabel } from "@/lib/domain/constants";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "admin") {
    redirect("/login");
  }

  const [ordersRaw, milestonesRaw, clientsRaw, inquiriesRaw, galleryRaw, articlesRaw] = await Promise.all([
    prisma.order.findMany({
      include: {
        client: true,
        currentMilestone: true,
        trackingLogs: {
          include: {
            toMilestone: { select: { code: true, name: true, sequence: true } },
          },
          orderBy: { eventAt: "desc" },
        },
        documents: {
          orderBy: { uploadedAt: "desc" },
        },
        issues: {
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.milestone.findMany({
      where: { isActive: true },
      orderBy: { sequence: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "client", status: "active" },
      include: {
        clientProfile: true,
        _count: { select: { clientOrders: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.inquiry.findMany({
      include: { _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.galleryItem.findMany({
      orderBy: { projectDate: "desc" },
    }),
    prisma.article.findMany({
      orderBy: { publishedAt: "desc" },
    }),
  ]);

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
    actualArrivalDate: o.actualArrivalDate ? o.actualArrivalDate.toISOString() : null,
    riskLevel: o.riskLevel,
    isDelayFlagged: o.isDelayFlagged,
    atd: o.atd ? o.atd.toISOString() : null,
    internalReferenceUrl: o.internalReferenceUrl,
    status: o.status,
    currentMilestoneId: o.currentMilestoneId,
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
    latestLog: o.trackingLogs[0]
      ? {
          id: o.trackingLogs[0].id,
          locationNote: o.trackingLogs[0].locationNote,
          delayNote: o.trackingLogs[0].delayNote,
          changedAt: o.trackingLogs[0].changedAt.toISOString(),
          eventAt: o.trackingLogs[0].eventAt.toISOString(),
        }
      : null,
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
    openIssuesCount: o.issues.filter((i) => i.status === "open").length,
    issues: o.issues.map((i) => ({
      id: i.id,
      category: i.category,
      description: i.description,
      severity: i.severity,
      status: i.status,
      createdAt: i.createdAt.toISOString(),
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
  }));

  const allMilestones = milestonesRaw.map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    phase: m.phase,
    sequence: m.sequence,
  }));

  const clients = clientsRaw.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    companyName: c.companyName,
    country: c.clientProfile?.country ?? "International",
    city: c.clientProfile?.city ?? null,
    phone: c.clientProfile?.phone ?? null,
    taxId: c.clientProfile?.taxId ?? null,
    orderCount: c._count.clientOrders,
    createdAt: c.createdAt.toISOString(),
  }));

  const inquiries = inquiriesRaw.map((i) => ({
    id: i.id,
    referenceCode: i.referenceCode,
    productCategory: productLabel(i.productCategory),
    specificationDetail: i.specificationDetail,
    packagingPreference: i.packagingPreference,
    volume: i.volume,
    destinationCountry: i.destinationCountry,
    destinationPort: i.destinationPort,
    companyName: i.companyName,
    contactName: i.contactName,
    businessEmail: i.businessEmail,
    phone: i.phone,
    status: i.status,
    orderCount: i._count.orders,
    incotermPreference: i.incotermPreference,
    notes: i.notes,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  }));

  const galleryItems = galleryRaw.map((g) => ({
    id: g.id,
    title: g.title,
    category: g.category,
    location: g.location,
    caption: g.caption,
    imageUrl: g.imageUrl,
    projectDate: g.projectDate.toISOString(),
    isPublished: g.isPublished,
  }));

  const articles = articlesRaw.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    category: a.category,
    excerpt: a.excerpt,
    content: a.content,
    coverImageUrl: a.coverImageUrl,
    authorName: a.authorName,
    isPublished: a.isPublished,
    publishedAt: a.publishedAt.toISOString(),
  }));

  return (
    <AdminWorkspaceView
      orders={orders}
      allMilestones={allMilestones}
      clients={clients}
      inquiries={inquiries}
      galleryItems={galleryItems}
      articles={articles}
    />
  );
}
