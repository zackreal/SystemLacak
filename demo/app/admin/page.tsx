"use client";

import { AdminWorkspaceView } from "@/components/admin/admin-workspace-view";
import { useDemo } from "@/lib/demo/store";
import { adminClients, adminInquiries, milestonesOf, staffOrders } from "@/lib/demo/views";

export default function AdminPage() {
  const s = useDemo();
  if (!s) return null;
  return <AdminWorkspaceView orders={staffOrders(s)} allMilestones={milestonesOf(s)} clients={adminClients(s)} inquiries={adminInquiries(s)} galleryItems={s.gallery} articles={s.articles} />;
}
