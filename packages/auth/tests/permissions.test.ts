import { describe, expect, it } from "vitest";

import { AuthorizationError, hasPermission, requirePermission, requireRole } from "../src/permissions.js";
import { canAccessWorkspace, requireWorkspaceAccess, type AuthenticatedPrincipal } from "../src/workspace-guard.js";

const student: AuthenticatedPrincipal = {
  email: "student@example.test",
  id: "user-student",
  role: "STUDENT",
  workspaceId: "workspace-student",
};

describe("role permissions", () => {
  it("grants administrative permissions only to the appropriate roles", () => {
    expect(hasPermission("SUPER_ADMIN", "admin:manage")).toBe(true);
    expect(hasPermission("ADMIN", "admin:read")).toBe(true);
    expect(hasPermission("ADMIN", "admin:manage")).toBe(false);
    expect(hasPermission("STUDENT", "admin:read")).toBe(false);
  });

  it("throws a typed authorization error for a denied permission or role", () => {
    expect(() => requirePermission("MENTOR", "admin:read")).toThrowError(AuthorizationError);
    expect(() => requireRole("STUDENT", ["ADMIN", "MENTOR"])).toThrowError(AuthorizationError);
  });
});

describe("workspace ownership guard", () => {
  it("allows a user to access only their active workspace when they own it", () => {
    expect(canAccessWorkspace(student, "workspace-student", "user-student")).toBe(true);
    expect(canAccessWorkspace(student, "workspace-other", "user-student")).toBe(false);
    expect(canAccessWorkspace(student, "workspace-student", "user-other")).toBe(false);
  });

  it("allows super administrators while denying unrelated students", () => {
    const superAdmin: AuthenticatedPrincipal = { ...student, id: "admin", role: "SUPER_ADMIN", workspaceId: "workspace-admin" };
    expect(canAccessWorkspace(superAdmin, "workspace-other", "user-other")).toBe(true);
    expect(() => requireWorkspaceAccess(student, "workspace-other", "user-other")).toThrowError(AuthorizationError);
  });
});
