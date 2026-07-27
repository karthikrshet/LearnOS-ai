import type { Role, UserId, WorkspaceId } from "@learnos/domain";
import { AuthorizationError } from "./permissions.js";
export interface AuthenticatedPrincipal { id: UserId; email: string; workspaceId: WorkspaceId; role: Role; }
export function canAccessWorkspace(principal: AuthenticatedPrincipal, workspaceId: WorkspaceId, ownerId: UserId): boolean { return principal.role === "SUPER_ADMIN" || (principal.workspaceId === workspaceId && principal.id === ownerId); }
export function requireWorkspaceAccess(principal: AuthenticatedPrincipal, workspaceId: WorkspaceId, ownerId: UserId): void { if (!canAccessWorkspace(principal, workspaceId, ownerId)) throw new AuthorizationError("WORKSPACE_DENIED"); }
