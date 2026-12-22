import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_FOLDERS = new Set(["gallery", "articles"]);
const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ folder: string; filename: string }> }
) {
  const { folder, filename } = await params;

  if (!ALLOWED_FOLDERS.has(folder)) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return new NextResponse("Invalid filename", { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) {
    return new NextResponse("Unsupported file type", { status: 400 });
  }

  const mediaRoot = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "storage", "media", folder);
  const absolutePath = path.resolve(mediaRoot, filename);
  if (!absolutePath.startsWith(`${mediaRoot}${path.sep}`)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  try {
    const file = await readFile(absolutePath);
    return new NextResponse(file, {
      headers: {
        "Content-Type": mime,
        "Content-Length": String(file.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Image not found", { status: 404 });
  }
}
