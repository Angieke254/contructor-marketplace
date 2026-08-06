import { redirect } from "next/navigation";

export default function AdminJobsPage() {
  redirect("/admin?tab=jobs");
}
