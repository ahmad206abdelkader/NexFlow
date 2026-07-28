import { checkout, polar, portal } from "@polar-sh/better-auth";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { createSocialProviders } from "@/features/auth/server/provider-config";
import { settingsNameSchema } from "@/features/settings/schema";
import prisma from "@/lib/db";
import { polarClient } from "./polar";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  trustedOrigins:
    process.env.NODE_ENV === "development"
      ? ["http://localhost:3000", "http://127.0.0.1:3000"]
      : [],
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  socialProviders: createSocialProviders(process.env),
  databaseHooks: {
    user: {
      update: {
        before: async (user) => {
          if (user.name === undefined) {
            return;
          }

          const name = settingsNameSchema.safeParse(user.name);
          if (!name.success) {
            throw new APIError("BAD_REQUEST", {
              message: "Display name is invalid.",
            });
          }

          return {
            data: {
              ...user,
              name: name.data,
            },
          };
        },
      },
    },
  },
  plugins: [
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            {
              productId: "54ca98ce-abe4-4e71-ba10-aa8952398a8f",
              slug: "newNexFlow",
            },
          ],
          successUrl: process.env.POLAR_SUCCESS_URL,
          authenticatedUsersOnly: true,
        }),
        portal(),
      ],
    }),
  ],
});
