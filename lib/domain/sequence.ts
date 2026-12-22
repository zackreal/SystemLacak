import type { Prisma } from "@prisma/client";

export type SequencePrefix = "RFQ" | "BC";

/**
 * Nomor urut aman per tahun: RFQ-2026-001, BC-2026-001 (digit bertambah otomatis setelah 999).
 * Memakai tabel Counter dengan increment atomik, bukan "cari nomor terakhir" yang bisa bentrok.
 * Bila counter belum ada, diinisialisasi dari nomor tertinggi yang sudah ada di database.
 */
export async function nextNumber(
  tx: Prisma.TransactionClient,
  prefix: SequencePrefix,
  year: number = new Date().getUTCFullYear()
): Promise<string> {
  const key = `${prefix}-${year}`;
  const existing = await tx.counter.findUnique({ where: { key } });
  if (!existing) {
    const codes =
      prefix === "RFQ"
        ? (await tx.inquiry.findMany({ where: { referenceCode: { startsWith: `${key}-` } }, select: { referenceCode: true } })).map((r) => r.referenceCode)
        : (await tx.order.findMany({ where: { orderNo: { startsWith: `${key}-` } }, select: { orderNo: true } })).map((r) => r.orderNo);
    const max = codes.reduce((m, c) => Math.max(m, Number.parseInt(c.slice(key.length + 1), 10) || 0), 0);
    await tx.counter.upsert({ where: { key }, create: { key, value: max }, update: {} });
  }
  const row = await tx.counter.update({ where: { key }, data: { value: { increment: 1 } } });
  return formatSequence(key, row.value);
}

export function formatSequence(key: string, value: number): string {
  return `${key}-${String(value).padStart(3, "0")}`;
}
