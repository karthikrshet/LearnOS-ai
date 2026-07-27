import { PageHeader } from "@/components/shared/page-header";
import { AdminOverview } from "@/features/admin/admin-overview";
import { auth, requirePermission } from "@learnos/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const roles = ["SUPER_ADMIN", "ADMIN", "MENTOR", "STUDENT"] as const;
type Role = (typeof roles)[number];

function isRole(value: unknown): value is Role {
  return typeof value === "string" && roles.includes(value as Role);
}

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = session?.user.role;
  if (!session?.user || !isRole(role)) redirect("/sign-in");
  try {
    requirePermission(role, "admin:read");
  } catch {
    redirect("/dashboard");
  }
  return <><PageHeader description="Monitor platform growth, workspace activity, uploads, and AI usage." title="Admin" /><AdminOverview /></>;
}
