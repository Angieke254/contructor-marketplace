import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { OnboardingForm } from "@/components/onboarding/OnboardingForm";

export const metadata = { title: "Welcome — Contractor Marketplace" };

// /onboarding lives outside (app) on purpose: it's a focused wizard
// and doesn't need the sidebar/top-nav chrome. Middleware handles
// gating; this page does defense-in-depth + DB checks.
export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const me = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, name: true },
  });
  if (!me) redirect("/login");
  if (me.role !== null) redirect("/dashboard");

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8 md:py-12">
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm md:p-8 dark:border-zinc-800 dark:bg-zinc-950">
        <header className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome{me.name ? `, ${me.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-zinc-500">
            Tell us how you plan to use the marketplace &mdash; we&apos;ll
            set up your account from there.
          </p>
        </header>

        <OnboardingForm />
      </div>
    </div>
  );
}
