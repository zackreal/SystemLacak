"use client";

/** Menjawab panggilan /api/... milik komponen asli langsung di browser. */
import { currentUser, getState, mutate, newId, notify } from "./store";
import { sessionPayload } from "./next-auth-react";

const uploadedPdfs = new Map<string, Blob>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function uploadDocument(orderId: string, form: FormData) {
  if (!currentUser(["admin"])) return json({ error: "Unauthorized. Admin privileges required." }, 401);
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "A PDF file is required." }, 400);
  if (file.size === 0 || file.size > 10 * 1024 * 1024) return json({ error: "PDF file must be between 1 byte and 10 MB." }, 400);
  if (!file.name.toLowerCase().endsWith(".pdf")) return json({ error: "Only PDF documents (.pdf) are allowed." }, 400);
  if ((await file.slice(0, 5).text()) !== "%PDF-") return json({ error: "Uploaded file is not a valid PDF binary." }, 400);
  const id = newId("doc");
  const originalName = String(form.get("title") || "").trim() || file.name;
  const type = String(form.get("type") || "OTHER");
  const visibility = form.get("visibility") === "internal" ? "internal" : "client";
  const found = mutate((s) => {
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return false;
    s.documents.unshift({ id, orderId, type, fileName: file.name, originalName, mimeType: "application/pdf", sizeBytes: file.size, version: 1, visibility, uploadedAt: new Date().toISOString() });
    if (visibility === "client") {
      notify(s, [order.clientId], { orderId, type: "document_shared", title: `New Export Document: ${order.orderNo}`, message: `${originalName} (${type}) is now available in your Document Hub.` });
    }
    return true;
  });
  if (!found) return json({ error: "Order not found." }, 404);
  uploadedPdfs.set(id, file);
  return json({ success: true, document: { id } });
}

/** Gambar dikecilkan agar muat di localStorage. */
async function uploadImage(form: FormData) {
  if (!currentUser(["admin"])) return json({ error: "Unauthorized. Admin privileges required." }, 401);
  const file = form.get("file");
  if (!(file instanceof File)) return json({ error: "Image file is required." }, 400);
  if (file.size === 0 || file.size > 5 * 1024 * 1024) return json({ error: "Image size must be between 1 byte and 5 MB." }, 400);
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return json({ error: "Only valid JPG, PNG, or WEBP images are supported." }, 400);
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return json({ success: true, url: canvas.toDataURL("image/jpeg", 0.78) });
  } catch {
    return json({ error: "Only valid JPG, PNG, or WEBP images are supported." }, 400);
  }
}

function notifications(method: string, body: { notificationId?: string; markAll?: boolean }) {
  const user = currentUser();
  if (!user) return json({ error: "Unauthorized" }, 401);
  if (method === "PATCH") {
    mutate((s) => {
      for (const n of s.notifications) if (n.userId === user.id && (body.markAll || n.id === body.notificationId)) n.isRead = true;
    });
    return json({ success: true });
  }
  const mine = getState().notifications.filter((n) => n.userId === user.id);
  return json({ unreadCount: mine.filter((n) => !n.isRead).length, notifications: mine.slice(0, 20) });
}

/** PDF satu halaman yang jelas-jelas bertanda contoh. */
function samplePdf(lines: string[]): Blob {
  const esc = (t: string) => t.replace(/[^\x20-\x7e]/g, "-").replace(/([\\()])/g, "\\$1");
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 20 : 11} Tf 56 ${i === 0 ? 770 : 740 - i * 20} Td (${esc(l)}) Tj ET`).join("\n");
  const stream = `${text}\n0.85 g BT /F1 64 Tf 0.7 0.7 -0.7 0.7 150 220 Tm (SAMPLE) Tj ET`;
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([out], { type: "application/pdf" });
}

export function openDocument(orderId: string, documentId: string): boolean {
  const s = getState();
  const user = currentUser();
  const order = s.orders.find((o) => o.id === orderId);
  const doc = s.documents.find((d) => d.id === documentId && d.orderId === orderId);
  if (!user || !order || !doc) return false;
  // Aturan akses yang sama dengan endpoint aslinya
  if (user.role === "client" && (order.clientId !== user.id || doc.visibility !== "client")) return false;
  const blob = uploadedPdfs.get(doc.id) ?? samplePdf([
    doc.originalName.replace(/\.pdf$/i, "").replace(/_/g, " "),
    `Order: ${order.orderNo}`, `Document type: ${doc.type}`, `Product: ${order.cargoDescription.slice(0, 80)}`,
    `Quantity: ${order.quantity} ${order.unit}`, `Route: ${order.originPort} to ${order.destinationPort}`, "",
    "This is a generated sample for a portfolio demo.", "It is not a real export document.",
  ]);
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

let installed = false;
export function installDemoApi() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.pathname : input.url;
    if (!url.startsWith("/api/")) return realFetch(input, init);
    const method = init?.method ?? "GET";
    if (url === "/api/auth/session") return json(sessionPayload());
    if (url === "/api/notifications") return notifications(method, init?.body ? JSON.parse(String(init.body)) : {});
    if (url === "/api/admin/media") return uploadImage(init?.body as FormData);
    const m = url.match(/^\/api\/admin\/orders\/([^/]+)\/documents$/);
    if (m) return uploadDocument(decodeURIComponent(m[1]), init?.body as FormData);
    return json({ error: "Not available in this demo." }, 404);
  };
}
