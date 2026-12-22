import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PortalTopbar } from "@/components/portal/portal-topbar";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "admin") {
    redirect("/login");
  }

  const userName = session.user?.name || "Operations Admin";
  const companyName = (session.user as { companyName?: string }).companyName || "Bumi Charcoal Export Team";

  return (
    <div className="portal flex min-h-[100dvh] flex-col">
      <PortalTopbar
        role="admin"
        userName={userName}
        companyName={companyName}
        roleBadgeText="Operations"
      />
      <div className="flex-1">{children}</div>
    </div>
  );
}
