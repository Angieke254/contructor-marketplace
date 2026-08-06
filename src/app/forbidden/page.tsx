import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-3xl font-semibold">403 — Forbidden</h1>
      <p className="mt-2 text-zinc-500">
        You do not have access to that page. If you think this is a mistake, contact an admin.
      </p>
      <Link href="/dashboard" className="mt-6 inline-block font-medium text-emerald-600 hover:underline">
        ← Back to dashboard
      </Link>
    </div>
  );
}
