import { access, stat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PRIVATE_DOCUMENT_ROOT = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "storage", "documents");

export function resolvePrivateDocumentPath(storagePath: string): string | null {
  const relativePath = storagePath.replace(/^[\\/]+/, "");
  if (!relativePath.startsWith("storage/documents/")) return null;

  const absolutePath = path.resolve(/*turbopackIgnore: true*/ process.cwd(), relativePath);
  if (!absolutePath.startsWith(`${PRIVATE_DOCUMENT_ROOT}${path.sep}`)) return null;
  if (path.extname(absolutePath).toLowerCase() !== ".pdf") return null;
  return absolutePath;
}

/**
 * Mengembalikan info file bila file benar-benar ada di penyimpanan privat, selain itu null.
 * Sistem TIDAK PERNAH membuat dokumen pengganti: dokumen ekspor punya konsekuensi hukum.
 */
export async function getPrivateDocumentInfo(storagePath: string) {
  const absolutePath = resolvePrivateDocumentPath(storagePath);
  if (!absolutePath) return null;

  try {
    await access(absolutePath);
    const file = await stat(absolutePath);
    if (!file.isFile()) return null;
    return { absolutePath, sizeBytes: file.size };
  } catch {
    return null;
  }
}

export function buildOrderDocumentStoragePath(orderNo: string, rawFileName: string): string {
  const safeOrderNo = orderNo.replace(/[^a-zA-Z0-9_-]/g, "_");
  const stripped = path.basename(rawFileName, path.extname(rawFileName));
  const safeStem = stripped.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^_+|_+$/g, "") || "document";
  const timestamp = Date.now();
  return `/storage/documents/orders/${safeOrderNo}/${timestamp}-${safeStem}.pdf`;
}

export async function savePrivatePdfDocument(storagePath: string, buffer: Buffer): Promise<{ absolutePath: string; sizeBytes: number } | null> {
  const absolutePath = resolvePrivateDocumentPath(storagePath);
  if (!absolutePath) return null;

  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, buffer);
  return { absolutePath, sizeBytes: buffer.byteLength };
}
