import type { UserRepository } from "@learnos/application";
import type { User, UserId } from "@learnos/domain";
import { prisma } from "../prisma/client.js";

export class PrismaUserRepository implements UserRepository {
  async findById(id: UserId): Promise<User | null> { return prisma.user.findUnique({ where: { id } }); }
  async findByEmail(email: string): Promise<User | null> { return prisma.user.findUnique({ where: { email: email.toLowerCase() } }); }
}
