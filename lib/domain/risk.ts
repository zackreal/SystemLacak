import type { Prisma } from "@prisma/client";

export type RiskLevel = "green" | "yellow" | "red";
export type Severity = "low" | "medium" | "high";

const RANK: Record<RiskLevel, number> = { green: 0, yellow: 1, red: 2 };
export const maxRisk = (a: RiskLevel, b: RiskLevel): RiskLevel => (RANK[a] >= RANK[b] ? a : b);

/** Ambang usulan BRD 17.2 — [TBC] sampai disetujui klien. */
export const RISK_THRESHOLDS = { yellowDays: 3, redDays: 7 } as const;

const DAY_MS = 86_400_000;

export function etaSlipDays(etaInitial: Date, etaCurrent: Date): number {
  return Math.round((etaCurrent.getTime() - etaInitial.getTime()) / DAY_MS);
}

/**
 * Satu-satunya sumber aturan risiko. Fungsi murni: tidak menyentuh database.
 * - Merah: ETA mundur > 7 hari, atau ada issue HIGH terbuka
 * - Kuning: ETA mundur > 3 hari, issue MEDIUM terbuka, atau ditandai terlambat
 */
export function computeRisk(input: {
  etaInitial: Date;
  etaCurrent: Date;
  openIssueSeverities: string[];
  isDelayFlagged: boolean;
}): RiskLevel {
  const slip = etaSlipDays(input.etaInitial, input.etaCurrent);
  let risk: RiskLevel = "green";
  if (slip > RISK_THRESHOLDS.redDays) risk = "red";
  else if (slip > RISK_THRESHOLDS.yellowDays) risk = "yellow";
  if (input.isDelayFlagged) risk = maxRisk(risk, "yellow");
  if (input.openIssueSeverities.includes("medium")) risk = maxRisk(risk, "yellow");
  if (input.openIssueSeverities.includes("high")) risk = "red";
  return risk;
}

/** Hitung ulang dan simpan risiko order. Panggil di dalam transaksi setelah perubahan ETA, issue, atau flag. */
export async function recalcOrderRisk(tx: Prisma.TransactionClient, orderId: string): Promise<RiskLevel> {
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    include: { issues: { where: { status: "open" }, select: { severity: true } } },
  });
  const riskLevel = computeRisk({
    etaInitial: order.etaInitial,
    etaCurrent: order.etaCurrent,
    openIssueSeverities: order.issues.map((i) => i.severity),
    isDelayFlagged: order.isDelayFlagged,
  });
  if (riskLevel !== order.riskLevel) {
    await tx.order.update({ where: { id: orderId }, data: { riskLevel } });
  }
  return riskLevel;
}
