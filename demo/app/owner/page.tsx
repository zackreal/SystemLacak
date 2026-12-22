"use client";

import { OwnerDashboardView } from "@/components/owner/owner-dashboard-view";
import { useDemo } from "@/lib/demo/store";
import { milestonesOf, staffOrders } from "@/lib/demo/views";

export default function OwnerPage() {
  const s = useDemo();
  if (!s) return null;
  const arrived = s.orders.filter((o) => o.status === "arrived" && o.actualArrivalDate);
  const count = (status: string) => s.inquiries.filter((i) => i.status === status).length;
  return (
    <OwnerDashboardView
      orders={staffOrders(s)}
      allMilestones={milestonesOf(s)}
      totalCargoValueActive={s.orders.filter((o) => o.status === "active").reduce((sum, o) => sum + (o.cargoValue ?? 0), 0)}
      onTimeCount={arrived.filter((o) => Date.parse(o.actualArrivalDate!) <= Date.parse(o.etaInitial)).length}
      totalArrivedCount={arrived.length}
      inquirySummary={{ total: s.inquiries.length, won: count("won"), lost: count("lost"), open: s.inquiries.length - count("won") - count("lost") }}
    />
  );
}
