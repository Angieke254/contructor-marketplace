import Link from "next/link";

// Minimal footer for the public marketing surface. Wraps at narrow widths.
// Renders nothing fancy — outbound links are external; internal links go
// to our own marketing routes.
export function MarketingFooter() {
  return (
    <footer className="mt-16 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:items-start sm:justify-between sm:py-10">
        <div className="space-y-1">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            Contractor Marketplace
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-500">
            Connecting clients with vetted contractors across Kenya.
          </p>
        </div>

        <nav className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Product
            </p>
            <Link
              href="/"
              className="text-zinc-700 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              Home
            </Link>
            <Link
              href="/about"
              className="text-zinc-700 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              About
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Support
            </p>
            <Link
              href="/contact"
              className="text-zinc-700 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              Contact
            </Link>
            <Link
              href="/login"
              className="text-zinc-700 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              Log in
            </Link>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Get started
            </p>
            <Link
              href="/register"
              className="text-zinc-700 hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              Sign up
            </Link>
          </div>
        </nav>
      </div>

      <div className="border-t border-zinc-200 px-4 py-4 dark:border-zinc-800">
        <p className="mx-auto max-w-6xl text-center text-xs text-zinc-500 dark:text-zinc-500">
          &copy; {new Date().getFullYear()} Contractor Marketplace.
        </p>
      </div>
    </footer>
  );
}
