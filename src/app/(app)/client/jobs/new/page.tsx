import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { CreateJobForm } from "@/components/client/CreateJobForm";

export const metadata = { title: "Post a new job — Contractor Marketplace" };

export default async function NewJobPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== Role.CLIENT) redirect("/forbidden");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Post a new job</CardTitle>
        <CardDescription>
          Describe the work you need done. Contractors in your area will be able to send you quotes.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CreateJobForm />
      </CardContent>
    </Card>
  );
}
