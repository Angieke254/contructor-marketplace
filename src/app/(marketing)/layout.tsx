import { MarketingFooter } from "@/components/marketing/MarketingFooter";

// Marketing-only layout. Adds the public-site footer to home, /about,
// /contact, etc. — without touching the (auth) or (app) route groups,
// which lay out their own chrome (TopNav, RoleNav, ToastProvider).
export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <main className="min-h-[calc(100vh-12rem)]">{children}</main>
      <MarketingFooter />
    </>
  );
}
