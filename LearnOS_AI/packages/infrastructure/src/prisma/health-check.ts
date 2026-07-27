import { parseDatabaseEnv } from "@learnos/config";

import { prisma } from "./client.js";

export interface DatabaseHealth {
  ok: boolean;
  checkedAt: Date;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealth> {
  parseDatabaseEnv();
  await prisma.$queryRaw`SELECT 1`;

  return { ok: true, checkedAt: new Date() };
}
