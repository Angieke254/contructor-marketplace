import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = session.user.role;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Welcome, {session.user.name ?? "there"}</h1>
        <p className="text-sm text-zinc-500">
          {role === null ? (
            <>You&apos;re almost set up — finish choosing your role to continue.</>
          ) : (
            <>
              You are signed in as a{" "}
              <span className="font-medium">{role.toLowerCase()}</span>.
            </>
          )}
        </p>
      </div>

      {role === "CLIENT" ? (
        <Card>
          <CardHeader>
            <CardTitle>Get started as a client</CardTitle>
            <CardDescription>Post a job and contractors will send you quotes.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/client"
              className="font-medium text-emerald-600 hover:underline"
            >
              Go to client overview →
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {role === "CONTRACTOR" ? (
        <Card>
          <CardHeader>
            <CardTitle>Get started as a contractor</CardTitle>
            <CardDescription>Browse open jobs and submit quotes.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/contractor"
              className="font-medium text-emerald-600 hover:underline"
            >
              Go to contractor overview →
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {role === "ADMIN" ? (
        <Card>
          <CardHeader>
            <CardTitle>Admin overview</CardTitle>
            <CardDescription>Manage users, jobs, and payments.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/admin" className="font-medium text-emerald-600 hover:underline">
              Go to admin overview →
            </Link>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
