import { redirect } from "next/navigation";

// RoleNav points here for the Users link. We honor the URL by
// redirecting to the search-param-driven tab on /admin.
export default function AdminUsersPage() {
  redirect("/admin?tab=users");
}
