"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";

interface NavItem {
  href: string;
  label: string;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  CLIENT: [
    { href: "/client", label: "Overview" },
    { href: "/client/jobs", label: "My Jobs" },
  ],
  CONTRACTOR: [
    { href: "/contractor", label: "Overview" },
    { href: "/contractor/browse", label: "Browse Jobs" },
    { href: "/contractor/quotes", label: "My Quotes" },
  ],
  ADMIN: [
    { href: "/admin", label: "Overview" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/jobs", label: "Jobs" },
    { href: "/admin/payments", label: "Payments" },
  ],
};

export function RoleNav({ role }: { role: Role | null }) {
  // usePathname must be called unconditionally. We don't bail on null
  // role here — middleware sends role=null users to /onboarding before
  // they can render this layout. If they sneak through (e.g. during a
  // router.refresh race), NAV_BY_ROLE[null] would throw, so guard the
  // lookup after the hooks have run.
  const items = role === null ? [] : NAV_BY_ROLE[role];
  const pathname = usePathname() ?? "";

  return (
    <>
      {/* Desktop sidebar — fixed-width left column on md+ */}
      <aside className="hidden w-56 shrink-0 border-r border-zinc-200 bg-white p-4 md:block dark:border-zinc-800 dark:bg-zinc-950">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {role ? role.toLowerCase() : "account"}
        </p>
        <ul className="space-y-1">
          {items.map((item) => {
            const isActive = isItemActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={
                    "block rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 " +
                    (isActive
                      ? "bg-emerald-50 font-medium text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                      : "")
                  }
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Mobile horizontal strip — full-width, scrollable */}
      <nav
        aria-label="Section navigation"
        className="md:hidden -mx-4 mb-2 flex items-center gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-4 py-2 dark:border-zinc-800 dark:bg-zinc-950"
      >
        {items.map((item) => {
          const isActive = isItemActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={
                "shrink-0 rounded-full px-3 py-1.5 text-sm transition-colors " +
                (isActive
                  ? "bg-emerald-600 text-white"
                  : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800")
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

// Treat exact-prefix matches as active. The bare parent route (e.g.
// /admin) also matches the Overview entry even when the URL has a
// query string like /admin?tab=users — pathname from usePathname()
// excludes the query, so this naturally works.
function isItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  return pathname.startsWith(href + "/");
}