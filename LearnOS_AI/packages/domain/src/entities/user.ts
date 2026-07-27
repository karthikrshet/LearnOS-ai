import type { Role, UserId } from "../types/index.js";

export interface User {
  id: UserId;
  email: string;
  name: string | null;
  role: Role;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
