import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PortalTopbar } from "@/components/portal/portal-topbar";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session || (session.user as { role: string }).role !== "owner") {
    redirect("/login");
  }

  const userName = session.user?.name || "Executive Owner";

  return (
    <div className="portal min-h-[100dvh]">
      <PortalTopbar role="owner" userName={userName} companyName="Bumi Charcoal" roleBadgeText="Business overview" />
      <main>{children}</main>
    </div>
  );
}
