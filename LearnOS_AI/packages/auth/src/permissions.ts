import type { Role } from "@learnos/domain";

export const permissions = ["workspace:read", "workspace:write", "workspace:manage", "admin:read", "admin:manage"] as const;
export type Permission = (typeof permissions)[number];
const grants: Readonly<Record<Role, readonly Permission[]>> = {
  SUPER_ADMIN: permissions, ADMIN: ["workspace:read", "workspace:write", "workspace:manage", "admin:read"],
  MENTOR: ["workspace:read", "workspace:write"], STUDENT: ["workspace:read", "workspace:write"]
};
export function hasPermission(role: Role, permission: Permission): boolean { return grants[role]?.includes(permission) ?? false; }
export function requirePermission(role: Role, permission: Permission): void { if (!hasPermission(role, permission)) throw new AuthorizationError("PERMISSION_DENIED"); }
export function requireRole(role: Role, allowed: readonly Role[]): void { if (!allowed.includes(role)) throw new AuthorizationError("ROLE_DENIED"); }
export class AuthorizationError extends Error { constructor(public readonly code: "PERMISSION_DENIED" | "ROLE_DENIED" | "WORKSPACE_DENIED") { super(code); } }
