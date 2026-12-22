/**
 * Shipment journey: the portal's signature element.
 * Each milestone is a dot on a line running from the factory to the destination port,
 * so progress reads like a route rather than a numbered label.
 */

export type JourneyTone = "ok" | "watch" | "problem" | "stopped" | "done";

const toneColor: Record<JourneyTone, string> = {
  ok: "var(--color-dye)",
  watch: "var(--color-sun)",
  problem: "var(--color-clay)",
  stopped: "var(--color-tx-faint)",
  done: "var(--color-leaf)",
};

interface JourneyProps {
  /** 1-based index of the current milestone */
  step: number;
  total: number;
  tone?: JourneyTone;
  /** compact = table row size */
  size?: "compact" | "full";
  labels?: string[];
  className?: string;
}

export function Journey({ step, total, tone = "ok", size = "compact", labels, className = "" }: JourneyProps) {
  const safeTotal = Math.max(1, total);
  const current = Math.min(Math.max(step, 0), safeTotal);
  const color = toneColor[tone];
  const pct = safeTotal === 1 ? 100 : ((current - 1) / (safeTotal - 1)) * 100;
  const dot = size === "full" ? 12 : 7;
  const currentDot = size === "full" ? 18 : 11;

  return (
    <div
      className={`relative ${className}`}
      role="img"
      aria-label={`Step ${current} of ${safeTotal}${labels?.[current - 1] ? `: ${labels[current - 1]}` : ""}`}
    >
      <div className="relative flex items-center justify-between" style={{ height: currentDot }}>
        <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[var(--color-rule)]" />
        <div
          className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full transition-[width] duration-500"
          style={{ width: `${Math.max(0, pct)}%`, background: color }}
        />
        {Array.from({ length: safeTotal }, (_, i) => {
          const n = i + 1;
          const passed = n < current;
          const isCurrent = n === current;
          const s = isCurrent ? currentDot : dot;
          return (
            <span
              key={n}
              title={labels?.[i]}
              className="relative z-10 rounded-full"
              style={{
                width: s,
                height: s,
                background: passed || isCurrent ? color : "var(--color-card)",
                border: passed || isCurrent ? "none" : "2px solid var(--color-rule)",
                boxShadow: isCurrent ? `0 0 0 ${size === "full" ? 5 : 3}px color-mix(in srgb, ${color} 18%, transparent)` : undefined,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

const chipStyles: Record<JourneyTone, string> = {
  ok: "bg-[var(--color-leaf-tint)] text-[var(--color-leaf)]",
  watch: "bg-[var(--color-sun-tint)] text-[var(--color-sun)]",
  problem: "bg-[var(--color-clay-tint)] text-[var(--color-clay)]",
  stopped: "bg-[var(--color-sunk)] text-[var(--color-tx-soft)]",
  done: "bg-[var(--color-leaf-tint)] text-[var(--color-leaf)]",
};

export function StatusChip({ tone, children, className = "" }: { tone: JourneyTone; children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${chipStyles[tone]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/** Maps the stored risk level (green/yellow/red) and order status to a tone + plain-language label. */
export function riskTone(riskLevel: string, status?: string): { tone: JourneyTone; label: string } {
  if (status === "cancelled") return { tone: "stopped", label: "Cancelled" };
  if (status === "arrived") return { tone: "done", label: "Arrived" };
  if (riskLevel === "red") return { tone: "problem", label: "Needs action" };
  if (riskLevel === "yellow") return { tone: "watch", label: "Watch closely" };
  return { tone: "ok", label: "On track" };
}
