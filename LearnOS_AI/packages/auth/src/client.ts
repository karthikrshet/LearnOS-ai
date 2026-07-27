"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields({
      user: { isActive: { required: false, type: "boolean" }, role: { required: false, type: "string" } },
      session: { activeWorkspaceId: { required: false, type: "string" } },
    }),
  ],
});
