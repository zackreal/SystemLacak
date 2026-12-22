"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  resolveOrderIssueAction,
  recordExportReportAuditAction,
} from "@/app/actions/orders";
import { X, ArrowSquareOut, MagnifyingGlass, DownloadSimple, CheckCircle } from "@phosphor-icons/react";
import { Journey, StatusChip, riskTone } from "@/components/portal/journey";
import { CountUp } from "@/components/public/motion";
import { formatDate as formatDateWib, formatDateTime } from "@/lib/format";
import { escapeCsvCell } from "@/lib/domain/csv";

/* ------------------------------------------------------------------ */
/*  Type definitions                                                   */
/* ------------------------------------------------------------------ */

interface Milestone {
  id: string;
  code: string;
  name: string;
  phase: string;
  sequence: number;
}

interface TrackingLog {
  id: string;
  locationNote: string | null;
  delayNote: string | null;
  reason: string | null;
  visibleToClient: boolean;
  changedAt: string;
  eventAt: string;
  toMilestone: { code: string; name: string; sequence: number };
}

interface DocumentItem {
  id: string;
  type: string;
  fileName: string;
  originalName: string;
  sizeBytes: number;
  visibility: string;
  uploadedAt: string;
}

interface IssueItem {
  id: string;
  category: string;
  description: string;
  severity: string;
  status: string;
  createdAt: string;
}

interface OrderItem {
  id: string;
  orderNo: string;
  blNumber: string | null;
  productCategory: string;
  cargoDescription: string;
  quantity: number;
  unit: string;
  cargoValue: number | null;
  currency: string;
  incoterm: string;
  originPort: string;
  destinationPort: string;
  destinationCountry: string;
  carrierName: string | null;
  etd: string | null;
  etaInitial: string;
  etaCurrent: string;
  actualArrivalDate: string | null;
  riskLevel: string;
  internalReferenceUrl: string | null;
  status: string;
  currentMilestone: Milestone;
  client: { id: string; name: string; companyName: string | null };
  trackingLogs: TrackingLog[];
  documents: DocumentItem[];
  issues: IssueItem[];
}

interface InquirySummary {
  total: number;
  won: number;
  lost: number;
  open: number;
}

interface OwnerDashboardViewProps {
  orders: OrderItem[];
  allMilestones: Milestone[];
  totalCargoValueActive: number;
  onTimeCount: number;
  totalArrivedCount: number;
  inquirySummary: InquirySummary;
}

/* ------------------------------------------------------------------ */
/*  Lookup maps                                                        */
/* ------------------------------------------------------------------ */

const phaseLabel: Record<string, string> = {
  production: "Production",
  packing_documents: "Packing & documents",
  shipping: "At sea",
  delivery: "Arrived",
};

const severityLabel: Record<string, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

/* ------------------------------------------------------------------ */
/*  Utility helpers                                                    */
/* ------------------------------------------------------------------ */

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return formatDateWib(iso);
}

function etaDeviationDays(etaInitial: string, etaCurrent: string): number {
  const a = new Date(etaInitial).getTime();
  const b = new Date(etaCurrent).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */

export function OwnerDashboardView({
  orders,
  allMilestones,
  totalCargoValueActive,
  onTimeCount,
  totalArrivedCount,
  inquirySummary,
}: OwnerDashboardViewProps) {
  const router = useRouter();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState<string>("all");
  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  const handleResolveIssue = async (issueId: string) => {
    setResolvingIssueId(issueId);
    setActionError("");
    try {
      const res = await resolveOrderIssueAction(issueId);
      if (!res.success) {
        setActionError(res.error || "The issue wasn't marked as resolved. Try again.");
        return;
      }
      router.refresh();
    } catch {
      setActionError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setResolvingIssueId(null);
    }
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;

  const handleExportCsv = async () => {
    const escapeCell = escapeCsvCell;

    const headers = [
      "Order No",
      "Client Company",
      "Product",
      "Quantity (MT)",
      "Cargo Value (USD)",
      "Incoterm",
      "Origin Port",
      "Destination Port",
      "Country",
      "Carrier",
      "B/L Number",
      "Milestone",
      "Status",
      "Risk Level",
      "ETA Initial",
      "ETA Current",
      "Documents Count",
      "Open Issues",
    ];

    const rows = filtered.map((o) => [
      o.orderNo,
      o.client.companyName ?? o.client.name,
      o.productCategory,
      o.quantity,
      o.cargoValue ?? "",
      o.incoterm,
      o.originPort,
      o.destinationPort,
      o.destinationCountry,
      o.carrierName ?? "",
      o.blNumber ?? "",
      o.currentMilestone.name,
      o.status,
      o.riskLevel,
      formatDate(o.etaInitial),
      formatDate(o.etaCurrent),
      o.documents.length,
      o.issues.filter((i) => i.status === "open").length,
    ]);

    const csvContent = [
      headers.map(escapeCell).join(","),
      ...rows.map((r) => r.map(escapeCell).join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `bumi-charcoal-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    await recordExportReportAuditAction("ORDER_PORTFOLIO_CSV", filtered.length);
  };

  // Live Analytics aggregations
  const inquiryWinRate =
    inquirySummary.total > 0
      ? Math.round((inquirySummary.won / inquirySummary.total) * 100)
      : 0;
  const totalVolumeMt = orders.reduce((sum, o) => sum + o.quantity, 0);
  const marketCount = new Set(orders.map((o) => o.destinationCountry)).size;
  const avgEtaDeviation =
    orders.length > 0
      ? (
          orders.reduce(
            (sum, o) => sum + etaDeviationDays(o.etaInitial, o.etaCurrent),
            0
          ) / orders.length
        ).toFixed(1)
      : "0.0";
  const ordersWithDocs = orders.filter((o) => o.documents.length > 0).length;
  const docCompletenessPct =
    orders.length > 0 ? Math.round((ordersWithDocs / orders.length) * 100) : 0;

  // KPI calculations
  const activeCount = orders.filter((o) => o.status === "active").length;
  // Risiko hanya bermakna untuk order aktif (BRD 17.1): order tiba/dibatalkan tidak dihitung
  const activeOrders = orders.filter((o) => o.status === "active");
  const redFlagCount = activeOrders.filter((o) => o.riskLevel === "red").length;
  const openIssueCount = orders.reduce(
    (sum, o) => sum + o.issues.filter((i) => i.status === "open").length,
    0
  );
  const otdRate =
    totalArrivedCount > 0
      ? Math.round((onTimeCount / totalArrivedCount) * 100)
      : 0;

  // Phase distribution for sparkline bar
  const phaseCounts = Object.entries(phaseLabel).map(([key, label]) => ({
    key,
    label,
    count: orders.filter(
      (o) => o.status === "active" && o.currentMilestone.phase === key
    ).length,
  }));
  const maxPhaseCount = Math.max(1, ...phaseCounts.map((p) => p.count));

  const filtered = orders.filter((o) => {
    const matchesSearch =
      o.orderNo.toLowerCase().includes(search.toLowerCase()) ||
      o.client.companyName?.toLowerCase().includes(search.toLowerCase()) ||
      o.destinationCountry.toLowerCase().includes(search.toLowerCase());
    const matchesRisk = riskFilter === "all" || (o.status === "active" && o.riskLevel === riskFilter);
    return matchesSearch && matchesRisk;
  });

  const attention = activeOrders.filter(
    (o) => o.riskLevel !== "green" || o.issues.some((i) => i.status === "open")
  );
  const totalMilestones = allMilestones.length || 10;
  const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

  const filters: { key: string; label: string; count: number }[] = [
    { key: "all", label: "All", count: orders.length },
    { key: "green", label: "On track", count: activeOrders.filter((o) => o.riskLevel === "green").length },
    { key: "yellow", label: "Watch closely", count: activeOrders.filter((o) => o.riskLevel === "yellow").length },
    { key: "red", label: "Needs action", count: activeOrders.filter((o) => o.riskLevel === "red").length },
  ];

  return (
    <div className="p-rise mx-auto max-w-[1400px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight">How exports are going</h1>
          <p className="mt-1 text-sm text-[var(--color-tx-soft)]">As of {formatDateTime(new Date())}. View only.</p>
        </div>
        <button type="button" onClick={handleExportCsv} className="p-btn p-btn-quiet">
          <DownloadSimple size={16} />
          Download as CSV
        </button>
      </div>

      {/* Headline numbers, in one calm strip */}
      <section className="p-panel mt-6 grid grid-cols-2 lg:grid-cols-4" aria-label="Summary">
        <Stat label="Orders in progress" value={<CountUp to={activeCount} duration={1} />} note="In production, packing or at sea" />
        <Stat label="Value in progress" value={<CountUp to={totalCargoValueActive} prefix="$" duration={1.2} />} note="USD, orders not yet arrived" />
        <Stat
          label="Arrived on time"
          value={totalArrivedCount > 0 ? <CountUp to={Number(otdRate)} suffix="%" duration={1} /> : "No data yet"}
          note={`${onTimeCount} of ${totalArrivedCount} arrived orders`}
        />
        <Stat
          label="To look at"
          value={<CountUp to={redFlagCount + openIssueCount} duration={1} />}
          note={`${redFlagCount} ${redFlagCount === 1 ? "order needs" : "orders need"} action, ${openIssueCount} open ${openIssueCount === 1 ? "issue" : "issues"}`}
          tone={redFlagCount + openIssueCount > 0 ? "clay" : undefined}
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Needs attention */}
        <section className="p-panel px-6 py-6" aria-labelledby="attention-heading">
          <h2 id="attention-heading" className="text-lg font-semibold">
            Needs your attention
          </h2>
          {attention.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--color-tx-soft)]">Nothing right now. Every order in progress is on track.</p>
          ) : (
            <ul className="mt-3 -mx-2">
              {attention.map((o) => {
                const dev = etaDeviationDays(o.etaInitial, o.etaCurrent);
                const openIssues = o.issues.filter((i) => i.status === "open").length;
                const { tone, label } = riskTone(o.riskLevel, o.status);
                const reasons = [
                  dev > 0 ? `arrival moved ${dev} ${dev === 1 ? "day" : "days"} later` : null,
                  openIssues > 0 ? `${openIssues} open ${openIssues === 1 ? "issue" : "issues"}` : null,
                ].filter(Boolean);
                return (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(o.id)}
                      className="flex w-full items-center gap-4 rounded-xl px-2 py-3 text-left transition hover:bg-[var(--color-canvas)]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">
                          {o.orderNo}
                          <span className="font-normal text-[var(--color-tx-soft)]"> for {o.client.companyName ?? o.client.name}</span>
                        </p>
                        <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">
                          {o.currentMilestone.name}
                          {reasons.length > 0 && `, ${reasons.join(", ")}`}
                        </p>
                      </div>
                      <StatusChip tone={tone}>{label}</StatusChip>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Where orders are */}
        <section className="p-panel px-6 py-6" aria-labelledby="flow-heading">
          <h2 id="flow-heading" className="text-lg font-semibold">
            Where orders are
          </h2>
          {activeCount === 0 ? (
            <p className="mt-2 text-sm text-[var(--color-tx-soft)]">No orders in progress.</p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {phaseCounts
                .filter((p) => p.key !== "delivery")
                .map((phase) => (
                  <div key={phase.key}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span>{phase.label}</span>
                      <span className="font-semibold tabular-nums">{phase.count}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--color-sunk)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-husk)] transition-[width] duration-500"
                        style={{ width: `${(phase.count / maxPhaseCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      </div>

      {/* All orders */}
      <section className="p-panel mt-6 overflow-hidden" aria-labelledby="orders-heading">
        <div className="flex flex-col gap-4 px-6 pt-6 pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 id="orders-heading" className="text-lg font-semibold">
              All orders
            </h2>
            <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">
              {filtered.length === orders.length ? `${orders.length} orders` : `Showing ${filtered.length} of ${orders.length}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-lg bg-[var(--color-sunk)] p-1" role="group" aria-label="Filter by status">
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={riskFilter === f.key}
                  onClick={() => setRiskFilter(f.key)}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${
                    riskFilter === f.key
                      ? "bg-[var(--color-card)] font-medium text-[var(--color-tx)] shadow-[0_1px_2px_rgba(43,40,37,0.08)]"
                      : "text-[var(--color-tx-soft)] hover:text-[var(--color-tx)]"
                  }`}
                >
                  {f.label} <span className="tabular-nums text-[var(--color-tx-faint)]">{f.count}</span>
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <MagnifyingGlass size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-tx-faint)]" />
              <input
                type="search"
                placeholder="Order, client or country"
                aria-label="Search orders"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="p-input py-2! pl-9!"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-y border-[var(--color-rule)] text-xs text-[var(--color-tx-soft)]">
                <th className="px-6 py-2.5 font-medium">Order</th>
                <th className="px-4 py-2.5 font-medium">Client</th>
                <th className="px-4 py-2.5 font-medium">Product</th>
                <th className="w-[220px] px-4 py-2.5 font-medium">Progress</th>
                <th className="px-4 py-2.5 font-medium">Arrival</th>
                <th className="px-6 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-[var(--color-tx-soft)]">
                    No orders match. Try another search or filter.
                  </td>
                </tr>
              )}
              {filtered.map((o) => {
                const { tone, label } = riskTone(o.riskLevel, o.status);
                return (
                  <tr
                    key={o.id}
                    onClick={() => setSelectedOrderId(o.id)}
                    className="cursor-pointer border-b border-[var(--color-rule)] transition-colors last:border-0 hover:bg-[var(--color-canvas)]"
                  >
                    <td className="px-6 py-3.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedOrderId(o.id);
                        }}
                        className="font-medium text-[var(--color-tx)] hover:text-[var(--color-dye)]"
                      >
                        {o.orderNo}
                      </button>
                      <p className="text-xs text-[var(--color-tx-soft)]">{o.destinationCountry}</p>
                    </td>
                    <td className="px-4 py-3.5">{o.client.companyName ?? o.client.name}</td>
                    <td className="px-4 py-3.5 text-[var(--color-tx-soft)]">
                      {o.productCategory}, {o.quantity} {o.unit}
                    </td>
                    <td className="px-4 py-3.5">
                      <Journey step={o.currentMilestone.sequence} total={totalMilestones} tone={tone} />
                      <p className="mt-1.5 truncate text-xs text-[var(--color-tx-soft)]">{o.currentMilestone.name}</p>
                    </td>
                    <td className="px-4 py-3.5 tabular-nums">{formatDate(o.actualArrivalDate || o.etaCurrent)}</td>
                    <td className="px-6 py-3.5">
                      <StatusChip tone={tone}>{label}</StatusChip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Supporting numbers */}
      <section className="p-panel mt-6 px-6 py-6" aria-labelledby="more-heading">
        <h2 id="more-heading" className="text-lg font-semibold">
          A bit more detail
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
          <Detail
            label="Quote requests"
            value={`${inquiryWinRate}% won`}
            note={`${inquirySummary.total} received: ${inquirySummary.open} still open, ${inquirySummary.won} won, ${inquirySummary.lost} lost`}
          />
          <Detail
            label="Volume"
            value={`${totalVolumeMt.toLocaleString("en-US", { maximumFractionDigits: 1 })} MT`}
            note={`Across all orders, shipping to ${marketCount} ${marketCount === 1 ? "country" : "countries"}`}
          />
          <Detail
            label="Arrival dates"
            value={Number(avgEtaDeviation) === 0 ? "Holding" : `${Number(avgEtaDeviation) > 0 ? "+" : ""}${avgEtaDeviation} days`}
            note="Average change from the first arrival date we gave buyers"
          />
          <Detail
            label="Documents"
            value={`${docCompletenessPct}%`}
            note={`${ordersWithDocs} of ${orders.length} orders have at least one export document uploaded`}
          />
        </dl>
      </section>

      {/* Order detail drawer */}
      <AnimatePresence>
        {selectedOrder && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-[#2b2825]/30"
              onClick={() => setSelectedOrderId(null)}
            />
            <motion.aside
              key="drawer"
              role="dialog"
              aria-modal="true"
              aria-label={`Order ${selectedOrder.orderNo}`}
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 280 }}
              className="portal fixed inset-y-0 right-0 z-50 w-full overflow-y-auto bg-[var(--color-card)] shadow-[-16px_0_48px_-16px_rgba(43,40,37,0.25)] sm:w-[540px] sm:rounded-l-2xl"
            >
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-[var(--color-card)] px-7 pt-7 pb-4">
                <div>
                  <p className="text-sm text-[var(--color-tx-soft)]">{selectedOrder.client.companyName ?? selectedOrder.client.name}</p>
                  <h3 className="text-2xl font-semibold">{selectedOrder.orderNo}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-tx-soft)] transition hover:bg-[var(--color-sunk)] hover:text-[var(--color-tx)]"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-8 px-7 pb-10">
                <div>
                  {(() => {
                    const { tone, label } = riskTone(selectedOrder.riskLevel, selectedOrder.status);
                    return (
                      <>
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-medium">{selectedOrder.currentMilestone.name}</p>
                          <StatusChip tone={tone}>{label}</StatusChip>
                        </div>
                        <Journey step={selectedOrder.currentMilestone.sequence} total={totalMilestones} tone={tone} className="mt-3" />
                      </>
                    );
                  })()}
                </div>

                {selectedOrder.cargoValue != null && (
                  <div className="rounded-xl bg-[var(--color-husk-tint)] px-5 py-4">
                    <p className="text-sm text-[var(--color-husk)]">Order value (only you can see this)</p>
                    <p className="mt-0.5 text-2xl font-semibold tabular-nums">
                      {money(selectedOrder.cargoValue)} <span className="text-base font-normal text-[var(--color-tx-soft)]">{selectedOrder.currency}</span>
                    </p>
                  </div>
                )}

                <section>
                  <h4 className="text-[15px] font-semibold">Shipment</h4>
                  <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-4">
                    <Field label="Product" value={selectedOrder.productCategory} />
                    <Field label="Volume" value={`${selectedOrder.quantity} ${selectedOrder.unit}`} />
                    <Field label="Incoterm" value={selectedOrder.incoterm} />
                    <Field label="Carrier" value={selectedOrder.carrierName || "Not booked yet"} />
                    <Field label="From" value={selectedOrder.originPort} />
                    <Field label="To" value={`${selectedOrder.destinationPort}, ${selectedOrder.destinationCountry}`} />
                    <Field label="First arrival date" value={formatDate(selectedOrder.etaInitial)} />
                    <Field
                      label={selectedOrder.actualArrivalDate ? "Arrived" : "Current arrival date"}
                      value={formatDate(selectedOrder.actualArrivalDate || selectedOrder.etaCurrent)}
                    />
                    {selectedOrder.blNumber && <Field label="Bill of lading" value={selectedOrder.blNumber} />}
                  </dl>
                  {selectedOrder.internalReferenceUrl && (
                    <a
                      href={selectedOrder.internalReferenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-dye)] hover:underline"
                    >
                      Track on the carrier&apos;s website
                      <ArrowSquareOut size={14} />
                    </a>
                  )}
                </section>

                <section>
                  <h4 className="text-[15px] font-semibold">Issues</h4>
                  {actionError && (
                    <div role="alert" className="mt-3 rounded-xl bg-[var(--color-clay-tint)] px-3.5 py-2.5 text-sm text-[var(--color-clay)]">
                      {actionError}
                    </div>
                  )}
                  {selectedOrder.issues.length === 0 ? (
                    <p className="mt-2 text-sm text-[var(--color-tx-soft)]">None reported.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {selectedOrder.issues.map((issue) => {
                        const open = issue.status === "open";
                        return (
                          <li
                            key={issue.id}
                            className={`rounded-xl px-4 py-3 ${open ? (issue.severity === "high" ? "bg-[var(--color-clay-tint)]" : "bg-[var(--color-sun-tint)]") : "bg-[var(--color-canvas)]"}`}
                          >
                            <div className="flex items-center justify-between gap-3 text-sm">
                              <span className="font-medium capitalize">{issue.category}</span>
                              <span className="text-xs text-[var(--color-tx-soft)]">
                                {open ? `${severityLabel[issue.severity] ?? issue.severity} priority` : "Resolved"}, {formatDate(issue.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 text-sm leading-relaxed">{issue.description}</p>
                            {open && (
                              <button
                                type="button"
                                onClick={() => handleResolveIssue(issue.id)}
                                disabled={resolvingIssueId === issue.id}
                                className="p-btn p-btn-quiet p-btn-sm mt-3"
                              >
                                <CheckCircle size={15} />
                                {resolvingIssueId === issue.id ? "Marking…" : "Mark as resolved"}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                <section>
                  <h4 className="text-[15px] font-semibold">Documents</h4>
                  {selectedOrder.documents.length === 0 ? (
                    <p className="mt-2 text-sm text-[var(--color-tx-soft)]">None uploaded yet.</p>
                  ) : (
                    <ul className="mt-2">
                      {selectedOrder.documents.map((doc) => (
                        <li key={doc.id} className="flex items-center gap-3 border-b border-[var(--color-rule)] py-3 last:border-0">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{doc.originalName}</p>
                            <p className="text-xs text-[var(--color-tx-soft)]">
                              {formatBytes(doc.sizeBytes)}, {formatDate(doc.uploadedAt)},{" "}
                              {doc.visibility === "client" ? "buyer can see it" : "internal only"}
                            </p>
                          </div>
                          <a
                            href={`/api/client/orders/${encodeURIComponent(selectedOrder.id)}/documents/${encodeURIComponent(doc.id)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-btn p-btn-quiet p-btn-sm"
                          >
                            Open
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section>
                  <h4 className="text-[15px] font-semibold">History</h4>
                  {selectedOrder.trackingLogs.length === 0 ? (
                    <p className="mt-2 text-sm text-[var(--color-tx-soft)]">No updates yet.</p>
                  ) : (
                    <ol className="mt-3 space-y-4">
                      {selectedOrder.trackingLogs.map((log) => (
                        <li key={log.id} className="text-sm">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <span className="font-medium">
                              {log.toMilestone.name}
                              {!log.visibleToClient && (
                                <span className="ml-2 rounded-full bg-[var(--color-sunk)] px-2 py-0.5 text-xs font-normal text-[var(--color-tx-soft)]">
                                  Hidden from buyer
                                </span>
                              )}
                            </span>
                            <time className="text-xs text-[var(--color-tx-soft)]">{formatDateTime(log.eventAt)}</time>
                          </div>
                          {log.locationNote && <p className="mt-0.5 text-[var(--color-tx-soft)]">{log.locationNote}</p>}
                          {log.delayNote && <p className="mt-0.5 text-[var(--color-sun)]">Delay: {log.delayNote}</p>}
                          {log.reason && <p className="mt-0.5 text-[var(--color-tx-soft)]">Why: {log.reason}</p>}
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function Stat({ label, value, note, tone }: { label: string; value: React.ReactNode; note: string; tone?: "clay" }) {
  return (
    <div className="border-[var(--color-rule)] px-6 py-5 [&:not(:first-child)]:border-l max-lg:[&:nth-child(3)]:border-l-0 max-lg:[&:nth-child(n+3)]:border-t">
      <p className="text-sm text-[var(--color-tx-soft)]">{label}</p>
      <p className={`mt-1 text-[28px] font-semibold leading-tight tabular-nums ${tone === "clay" ? "text-[var(--color-clay)]" : ""}`}>
        {value}
      </p>
      <p className="mt-1 text-xs leading-snug text-[var(--color-tx-soft)]">{note}</p>
    </div>
  );
}

function Detail({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-[var(--color-rule)] pb-4">
      <div>
        <dt className="text-sm font-medium">{label}</dt>
        <p className="mt-0.5 text-sm text-[var(--color-tx-soft)]">{note}</p>
      </div>
      <dd className="shrink-0 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[var(--color-tx-soft)]">{label}</dt>
      <dd className="mt-0.5 text-sm">{value}</dd>
    </div>
  );
}
