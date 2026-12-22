"use client";

import { RoleGate } from "@/components/demo-shell";
import { PortalTopbar } from "@/components/portal/portal-topbar";
import { currentUser, useDemo } from "@/lib/demo/store";

export default function Layout({ children }: { children: React.ReactNode }) {
  const user = useDemo() ? currentUser() : null;
  return (
    <RoleGate role="owner">
      <div className="portal flex min-h-[100dvh] flex-col">
        <PortalTopbar role="owner" userName={user?.name ?? ""} companyName={"Bumi Charcoal"} roleBadgeText="Business overview" />
        <main className="flex-1">{children}</main>
      </div>
    </RoleGate>
  );
}
