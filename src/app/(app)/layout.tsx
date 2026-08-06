import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { RoleNav } from "@/components/nav/RoleNav";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata = { title: "Dashboard — Contractor Marketplace" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Suspended-account re-check. The login boundary blocks new sign-ins
  // (Credentials.authorize returns null), but a JWT issued before the
  // suspension stays valid for the rest of its TTL. Without this check,
  // an admin who flips `suspended` mid-session wouldn't kick the user
  // out until they re-authenticated. One indexed-by-id lookup per
  // (app) render — fine for the request volume we'd see here.
  const fresh = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { suspended: true },
  });
  if (fresh?.suspended) redirect("/login?error=suspended");

  return (
    <ToastProvider>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 md:flex-row md:gap-6 md:py-8">
        <RoleNav role={session.user.role} />
        <section className="min-w-0 flex-1">{children}</section>
      </div>
    </ToastProvider>
  );
}
