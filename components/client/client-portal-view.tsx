"use client";

import { useState } from "react";
import { FilePdf, WhatsappLogo } from "@phosphor-icons/react";
import { formatDate, formatDateTime, formatDayMonth } from "@/lib/format";
import { Journey, StatusChip, type JourneyTone } from "@/components/portal/journey";
import { whatsappUrl } from "@/lib/company";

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
  eventAt: string;
  toMilestone: {
    code: string;
    name: string;
    sequence: number;
  };
}

interface DocumentItem {
  id: string;
  type: string;
  fileName: string;
  originalName: string;
  sizeBytes: number;
  fileAvailable: boolean;
  uploadedAt: string;
}

interface ClientOrder {
  id: string;
  orderNo: string;
  blNumber: string | null;
  productCategory: string;
  cargoDescription: string;
  quantity: number;
  unit: string;
  incoterm: string;
  originPort: string;
  destinationPort: string;
  destinationCountry: string;
  carrierName: string | null;
  etd: string | null;
  etaInitial: string;
  etaCurrent: string;
  actualArrivalDate: string | null;
  status: string;
  atd: string | null;
  isDelayed: boolean;
  currentMilestone: Milestone;
  trackingLogs: TrackingLog[];
  documents: DocumentItem[];
}

interface ClientPortalViewProps {
  orders: ClientOrder[];
  allMilestones: Milestone[];
}

/** One plain sentence describing where the order is, written for the buyer. */
function headline(order: ClientOrder): string {
  if (order.status === "cancelled") return "This order was cancelled";
  if (order.status === "arrived" || order.actualArrivalDate) return `Arrived at ${order.destinationPort}`;
  switch (order.currentMilestone.phase) {
    case "production":
      return "Being made in Central Java";
    case "packing_documents":
      return "Being packed and prepared for export";
    case "shipping":
      return `On its way to ${order.destinationPort}`;
    case "delivery":
      return `Arrived at ${order.destinationPort}`;
    default:
      return order.currentMilestone.name;
  }
}

function toneFor(order: ClientOrder): JourneyTone {
  if (order.status === "cancelled") return "stopped";
  if (order.status === "arrived" || order.actualArrivalDate) return "done";
  if (order.isDelayed) return "watch";
  return "ok";
}

const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function ClientPortalView({ orders, allMilestones }: ClientPortalViewProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string>(orders[0]?.id ?? "");
  const order = orders.find((o) => o.id === selectedOrderId) || orders[0];
  const total = allMilestones.length || 10;

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold">No orders yet</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-tx-soft)]">
          Once Bumi Charcoal confirms an order for you, you&apos;ll be able to follow it here, from production to arrival.
        </p>
      </div>
    );
  }

  const tone = toneFor(order);
  const arrived = Boolean(order.actualArrivalDate);
  const etaRevised = !arrived && order.etaCurrent !== order.etaInitial;
  const latest = order.trackingLogs[0];

  const facts: { label: string; value: string }[] = [
    { label: "Product", value: order.productCategory },
    { label: "Volume", value: `${order.quantity} ${order.unit}` },
    { label: "Incoterm", value: order.incoterm },
    { label: "From", value: order.originPort },
    { label: "To", value: `${order.destinationPort}, ${order.destinationCountry}` },
    { label: "Carrier", value: order.carrierName || "Not booked yet" },
    {
      label: order.atd ? "Departed" : "Planned departure",
      value: order.atd ? formatDate(order.atd) : order.etd ? formatDate(order.etd) : "Not set yet",
    },
    { label: "Bill of lading", value: order.blNumber || "Issued after departure" },
  ];

  return (
    <div className="p-rise mx-auto max-w-[1200px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      {/* Order switcher: only worth showing when there is something to switch between */}
      {orders.length > 1 && (
        <nav aria-label="Your orders" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1">
          {orders.map((o) => {
            const selected = o.id === order.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedOrderId(o.id)}
                className={`w-60 shrink-0 rounded-xl p-4 text-left transition ${
                  selected
                    ? "bg-[var(--color-card)] shadow-[0_1px_2px_rgba(43,40,37,0.05),0_8px_24px_-12px_rgba(43,40,37,0.18)] ring-1 ring-[var(--color-rule)]"
                    : "bg-transparent hover:bg-[var(--color-sunk)]"
                }`}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{o.orderNo}</span>
                  <span className="text-xs text-[var(--color-tx-soft)]">
                    {o.actualArrivalDate ? "Arrived" : `ETA ${formatDayMonth(o.etaCurrent)}`}
                  </span>
                </span>
                <span className="mt-0.5 block truncate text-xs text-[var(--color-tx-soft)]">
                  {o.productCategory} to {o.destinationCountry}
                </span>
                <Journey step={o.currentMilestone.sequence} total={total} tone={toneFor(o)} className="mt-3" />
              </button>
            );
          })}
        </nav>
      )}

      {/* The order, front and centre */}
      <section className="p-panel px-6 py-7 sm:px-10 sm:py-9">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-sm text-[var(--color-tx-soft)]">
              <span className="font-medium text-[var(--color-tx)]">{order.orderNo}</span>
              {order.isDelayed && !arrived && <StatusChip tone="watch">Running late</StatusChip>}
              {order.status === "cancelled" && <StatusChip tone="stopped">Cancelled</StatusChip>}
            </div>
            <h1 className="mt-2 text-[28px] font-semibold leading-tight sm:text-[34px]">{headline(order)}</h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-[var(--color-tx-soft)]">{order.cargoDescription}</p>
          </div>

          <div className="rounded-xl bg-[var(--color-husk-tint)] px-5 py-4 sm:text-right">
            <p className="text-sm text-[var(--color-husk)]">{arrived ? "Arrived on" : "Expected arrival"}</p>
            <p className="mt-0.5 text-2xl font-semibold tabular-nums">
              {formatDate(order.actualArrivalDate || order.etaCurrent)}
            </p>
            {etaRevised && (
              <p className="mt-0.5 text-xs text-[var(--color-tx-soft)]">
                Originally <span className="line-through">{formatDate(order.etaInitial)}</span>
              </p>
            )}
          </div>
        </div>

        {/* Journey across all milestones */}
        <div className="mt-10">
          <Journey
            step={order.currentMilestone.sequence}
            total={total}
            tone={tone}
            size="full"
            labels={allMilestones.map((m) => m.name)}
          />
          <div className="mt-3 flex justify-between text-xs text-[var(--color-tx-soft)]">
            <span>Order confirmed</span>
            <span>Arrived at port</span>
          </div>
          <p className="mt-5 text-sm">
            <span className="font-medium">Now: {order.currentMilestone.name}</span>
            <span className="text-[var(--color-tx-soft)]">
              {" "}
              · step {order.currentMilestone.sequence} of {total}
            </span>
          </p>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--color-rule)] pt-7 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="min-w-0">
              <dt className="text-xs text-[var(--color-tx-soft)]">{f.label}</dt>
              <dd className="mt-1 truncate text-sm font-medium" title={f.value}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        {/* Updates */}
        <section className="p-panel px-6 py-7 sm:px-8" aria-labelledby="updates-heading">
          <h2 id="updates-heading" className="text-lg font-semibold">
            Updates
          </h2>

          {latest?.delayNote && (
            <div className="mt-4 rounded-xl bg-[var(--color-sun-tint)] px-4 py-3 text-sm text-[var(--color-sun)]">
              {latest.delayNote}
            </div>
          )}

          {order.trackingLogs.length > 0 ? (
            <ol className="mt-5">
              {order.trackingLogs.map((log, idx) => {
                const isLatest = idx === 0;
                const isLast = idx === order.trackingLogs.length - 1;
                return (
                  <li key={log.id} className="relative flex gap-4 pb-6 last:pb-0">
                    {!isLast && (
                      <span className="absolute top-3 left-[5px] h-full w-[2px] bg-[var(--color-rule)]" aria-hidden="true" />
                    )}
                    <span
                      className={`relative mt-1.5 h-3 w-3 shrink-0 rounded-full ${
                        isLatest ? "bg-[var(--color-dye)] ring-4 ring-[var(--color-dye-tint)]" : "bg-[var(--color-tx-faint)]"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className={`text-sm ${isLatest ? "font-semibold" : "font-medium"}`}>{log.toMilestone.name}</p>
                        <time className="text-xs text-[var(--color-tx-soft)]" dateTime={log.eventAt}>
                          {isLatest ? formatDateTime(log.eventAt) : formatDate(log.eventAt)}
                        </time>
                      </div>
                      {log.locationNote && (
                        <p className="mt-1 text-sm leading-relaxed text-[var(--color-tx-soft)]">{log.locationNote}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="mt-3 text-sm text-[var(--color-tx-soft)]">
              Nothing yet. You&apos;ll see each step here as the order moves along.
            </p>
          )}
        </section>

        <div className="space-y-6">
          {/* Documents */}
          <section className="p-panel px-6 py-7" aria-labelledby="docs-heading">
            <h2 id="docs-heading" className="text-lg font-semibold">
              Documents
            </h2>
            {order.documents.length > 0 ? (
              <ul className="mt-4 space-y-1">
                {order.documents.map((doc) => (
                  <li key={doc.id} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-[var(--color-canvas)]">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-clay-tint)] text-[var(--color-clay)]">
                      <FilePdf size={20} weight="fill" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium" title={doc.originalName}>
                        {doc.originalName}
                      </p>
                      <p className="text-xs text-[var(--color-tx-soft)]">
                        {fileSize(doc.sizeBytes)}, added {formatDayMonth(doc.uploadedAt)}
                      </p>
                    </div>
                    {doc.fileAvailable ? (
                      <a
                        href={`/api/client/orders/${encodeURIComponent(order.id)}/documents/${encodeURIComponent(doc.id)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-btn p-btn-quiet p-btn-sm"
                        aria-label={`Open ${doc.originalName} in a new tab`}
                      >
                        Open
                      </a>
                    ) : (
                      <span className="text-xs text-[var(--color-tx-soft)]">Not uploaded yet</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-tx-soft)]">
                The invoice, packing list, certificates and bill of lading will show up here as soon as they&apos;re ready.
              </p>
            )}
          </section>

          {/* Help */}
          <section className="rounded-xl bg-[var(--color-dye-tint)] px-6 py-6">
            <h2 className="text-[15px] font-semibold text-[var(--color-dye-deep)]">Questions about this order?</h2>
            <p className="mt-1 text-sm leading-relaxed text-[var(--color-dye-deep)]/80">
              Our export team replies on WhatsApp during Indonesian office hours (WIB).
            </p>
            <a
              href={whatsappUrl(`Hello Bumi Charcoal, I have a question about order ${order.orderNo}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-btn p-btn-primary mt-4"
            >
              <WhatsappLogo size={18} weight="fill" />
              Chat on WhatsApp
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
