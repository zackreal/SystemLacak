import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PortalTopbar } from "@/components/portal/portal-topbar";

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "client") {
    redirect("/login");
  }

  const userName = session.user?.name || "Client Representative";
  const companyName = (session.user as { companyName?: string }).companyName || "Importer Organization";

  return (
    <div className="portal flex min-h-[100dvh] flex-col">
      <PortalTopbar
        role="client"
        userName={userName}
        companyName={companyName}
        roleBadgeText="Your shipments"
      />
      <div className="flex-1">{children}</div>
    </div>
  );
}
