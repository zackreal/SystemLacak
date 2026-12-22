"use client";

import { ClientPortalView } from "@/components/client/client-portal-view";
import { useDemo } from "@/lib/demo/store";
import { clientOrders, milestonesOf } from "@/lib/demo/views";

export default function ClientPage() {
  const s = useDemo();
  if (!s?.sessionUserId) return null;
  return <ClientPortalView orders={clientOrders(s, s.sessionUserId)} allMilestones={milestonesOf(s)} />;
}
