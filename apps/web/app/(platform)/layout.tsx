import type { ReactNode } from "react";

import { auth } from "@learnos/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";

export default async function PlatformLayout({ children }: Readonly<{ children: ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !session.session || session.user.isActive === false) redirect("/sign-in");
  return <AppShell>{children}</AppShell>;
}
