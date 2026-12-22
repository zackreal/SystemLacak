"use client";

import { RoleGate } from "@/components/demo-shell";
import { PortalTopbar } from "@/components/portal/portal-topbar";
import { currentUser, useDemo } from "@/lib/demo/store";

export default function Layout({ children }: { children: React.ReactNode }) {
  const user = useDemo() ? currentUser() : null;
  return (
    <RoleGate role="client">
      <div className="portal flex min-h-[100dvh] flex-col">
        <PortalTopbar role="client" userName={user?.name ?? ""} companyName={user?.companyName ?? undefined} roleBadgeText="Your shipments" />
        <main className="flex-1">{children}</main>
      </div>
    </RoleGate>
  );
}
