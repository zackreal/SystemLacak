import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildOrderDocumentStoragePath, savePrivatePdfDocument } from "@/lib/private-documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_DOC_TYPES = new Set([
  "BL",
  "COMMERCIAL_INVOICE",
  "PACKING_LIST",
  "PEB",
  "PIB",
  "COA",
  "COO",
  "MSDS",
  "OTHER",
]);

export async function POST(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user as { role?: string }).role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 401 });
  }

  const { orderId } = await params;
  const adminUserId = (session.user as { id: string }).id;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, orderNo: true, clientId: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form payload." }, { status: 400 });
  }

  const file = formData.get("file");
  const titleRaw = String(formData.get("title") || "").trim();
  const typeRaw = String(formData.get("type") || "OTHER").trim();
  const visibilityRaw = String(formData.get("visibility") || "client").trim();

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A PDF file is required." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "PDF file must be between 1 byte and 10 MB." },
      { status: 400 }
    );
  }

  const isPdfName = file.name.toLowerCase().endsWith(".pdf");
  const isPdfMime = file.type === "application/pdf" || file.type === "";
  if (!isPdfName || !isPdfMime) {
    return NextResponse.json({ error: "Only PDF documents (.pdf) are allowed." }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // Verify %PDF- magic header
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return NextResponse.json(
      { error: "Uploaded file is not a valid PDF binary." },
      { status: 400 }
    );
  }

  const docType = ALLOWED_DOC_TYPES.has(typeRaw) ? typeRaw : "OTHER";
  const visibility = visibilityRaw === "internal" ? "internal" : "client";
  const originalName = titleRaw || file.name;
  const storagePath = buildOrderDocumentStoragePath(order.orderNo, originalName);

  const saved = await savePrivatePdfDocument(storagePath, buffer);
  if (!saved) {
    return NextResponse.json({ error: "Failed to persist document to private storage." }, { status: 500 });
  }

  const docRecord = await prisma.document.create({
    data: {
      orderId: order.id,
      type: docType,
      fileName: file.name,
      originalName,
      storagePath,
      mimeType: "application/pdf",
      sizeBytes: saved.sizeBytes,
      version: 1,
      visibility,
      uploadedById: adminUserId,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: adminUserId,
      action: "UPLOAD_DOC",
      entity: "document",
      entityId: docRecord.id,
      details: JSON.stringify({
        orderNo: order.orderNo,
        type: docType,
        visibility,
        sizeBytes: saved.sizeBytes,
      }),
    },
  });

  if (visibility === "client") {
    await prisma.notification.create({
      data: {
        userId: order.clientId,
        orderId: order.id,
        type: "document_shared",
        title: `New Export Document: ${order.orderNo}`,
        message: `${originalName} (${docType}) is now available in your Document Hub.`,
      },
    });
  }

  revalidatePath("/admin");
  revalidatePath("/owner");
  revalidatePath("/client");

  return NextResponse.json({
    success: true,
    document: {
      id: docRecord.id,
      type: docRecord.type,
      fileName: docRecord.fileName,
      originalName: docRecord.originalName,
      sizeBytes: docRecord.sizeBytes,
      visibility: docRecord.visibility,
      uploadedAt: docRecord.uploadedAt.toISOString(),
    },
  });
}
