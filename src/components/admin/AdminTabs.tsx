"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

// Admin tabs — driven by ?tab=<key>. Mirrors the URLSearchParams pattern
// used by JobStatusFilter.tsx for /client/jobs?status=. "stats" is the
// default and emits no query param so the bare /admin URL still works.

const TABS = [
  { key: "stats", label: "Stats" },
  { key: "users", label: "Users" },
  { key: "jobs", label: "Jobs" },
  { key: "payments", label: "Payments" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function isTabKey(v: string | null | undefined): v is TabKey {
  return !!v && TABS.some((t) => t.key === v);
}

export function AdminTabs() {
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get("tab");
  const active: TabKey = isTabKey(raw) ? raw : "stats";

  function hrefFor(key: TabKey) {
    const search = new URLSearchParams(params.toString());
    if (key === "stats") search.delete("tab");
    else search.set("tab", key);
    const qs = search.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <div
      role="tablist"
      aria-label="Admin sections"
      className="flex flex-wrap gap-1 border-b border-zinc-200 dark:border-zinc-800"
    >
      {TABS.map((t) => {
        const isActive = active === t.key;
        return (
          <Link
            key={t.key}
            href={hrefFor(t.key)}
            role="tab"
            aria-selected={isActive}
            className={
              "inline-flex items-center border-b-2 px-3 py-2 text-sm font-medium transition-colors " +
              (isActive
                ? "border-emerald-600 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300"
                : "border-transparent text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100")
            }
          >
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
