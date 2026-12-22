import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPrivateDocumentInfo } from "@/lib/private-documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderId: string; documentId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { orderId, documentId } = await params;
  const user = session.user as { id: string; role: string };
  const isStaff = user.role === "admin" || user.role === "owner";

  if (!isStaff && user.role !== "client") {
    return new NextResponse("Forbidden", { status: 403 });
  }

  // Authorization logic:
  // - Admin and Owner can view/download ALL documents (both "client" and "internal")
  // - Client can only view/download their own order's documents where visibility is "client"
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      orderId,
      ...(user.role === "client"
        ? {
            visibility: "client",
            order: { clientId: user.id },
          }
        : {}),
    },
    select: {
      storagePath: true,
      originalName: true,
      mimeType: true,
    },
  });

  if (!document) {
    return new NextResponse("Document not found or unauthorized", { status: 404 });
  }

  const fileInfo = await getPrivateDocumentInfo(document.storagePath);
  if (!fileInfo) {
    return new NextResponse("Document file is not available", { status: 404 });
  }

  try {
    const file = await readFile(fileInfo.absolutePath);
    const fallbackName = document.originalName.replace(/[\r\n"\\]/g, "_");
    return new NextResponse(file, {
      headers: {
        "Content-Type": document.mimeType || "application/pdf",
        "Content-Disposition": `inline; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
        "Content-Length": String(file.byteLength),
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Document file is not available", { status: 404 });
  }
}
