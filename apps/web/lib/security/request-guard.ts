import "server-only";

import { auth, AuthorizationError, requirePermission, requireWorkspaceAccess, type AuthenticatedPrincipal, type Permission } from "@learnos/auth";
import { headers } from "next/headers";

export class RequestAuthenticationError extends Error { constructor() { super("UNAUTHENTICATED"); } }

export async function requirePrincipal(): Promise<AuthenticatedPrincipal> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !session.session) throw new RequestAuthenticationError();
  const user = session.user as { id: string; email: string; role?: AuthenticatedPrincipal["role"] };
  const activeWorkspaceId = (session.session as { activeWorkspaceId?: string | null }).activeWorkspaceId;
  if (!user.role || !activeWorkspaceId) throw new RequestAuthenticationError();
  return { id: user.id, email: user.email, role: user.role, workspaceId: activeWorkspaceId };
}

export async function requireRequestPermission(permission: Permission): Promise<AuthenticatedPrincipal> {
  const principal = await requirePrincipal();
  requirePermission(principal.role, permission);
  return principal;
}

export async function requireOwnedWorkspace(workspaceId: string, ownerId: string): Promise<AuthenticatedPrincipal> {
  const principal = await requirePrincipal();
  requireWorkspaceAccess(principal, workspaceId, ownerId);
  return principal;
}

export function toSecurityResponse(error: unknown): Response {
  if (error instanceof RequestAuthenticationError) return Response.json({ error: error.message }, { status: 401 });
  if (error instanceof AuthorizationError) return Response.json({ error: error.code }, { status: 403 });
  return Response.json({ error: "INTERNAL_ERROR" }, { status: 500 });
}
