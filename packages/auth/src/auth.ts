import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@learnos/infrastructure/prisma";
import { createEmailProvider } from "./email.js";
import { hashPassword, verifyPassword } from "./password.js";

async function deliver(to: string, subject: string, url: string): Promise<void> {
  const emailProvider = createEmailProvider(process.env);
  await emailProvider.send({ to, subject, text: url, html: `<p><a href="${url}">${subject}</a></p>` });
}
export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  user: {
    additionalFields: {
      role: { type: ["SUPER_ADMIN", "ADMIN", "STUDENT", "MENTOR"], required: false, defaultValue: "STUDENT", input: false },
      isActive: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  session: {
    additionalFields: {
      activeWorkspaceId: { type: "string", required: false, input: false },
    },
  },
  emailAndPassword: { enabled: true, requireEmailVerification: true, password: { hash: hashPassword, verify: verifyPassword }, sendResetPassword: async ({ user, url }) => deliver(user.email, "Reset your LearnOS password", url) },
  emailVerification: { sendVerificationEmail: async ({ user, url }) => deliver(user.email, "Verify your LearnOS email", url) },
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } } : {}),
    ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET ? { github: { clientId: process.env.GITHUB_CLIENT_ID, clientSecret: process.env.GITHUB_CLIENT_SECRET } } : {})
  },
  advanced: { defaultCookieAttributes: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" } },
  plugins: [nextCookies()]
});
