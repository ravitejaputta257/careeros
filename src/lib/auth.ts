import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { recordUserLogin } from "@/server/auth/auth-service";

const env = getServerEnv();

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
    minPasswordLength: 12,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      platformRole: {
        type: ["USER", "SUPPORT", "ADMIN", "SUPER_ADMIN"],
        required: false,
        defaultValue: "USER",
        input: false,
      },
      status: {
        type: ["PENDING_VERIFICATION", "ACTIVE", "SUSPENDED", "DELETED"],
        required: false,
        defaultValue: "ACTIVE",
        input: false,
      },
      locale: {
        type: "string",
        required: false,
        defaultValue: "en",
        input: false,
      },
      timezone: {
        type: "string",
        required: false,
        defaultValue: "UTC",
        input: false,
      },
    },
  },
  advanced: {
    database: {
      generateId: false,
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          await recordUserLogin(session.userId);
        },
      },
    },
  },
});
