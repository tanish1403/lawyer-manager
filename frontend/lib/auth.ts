import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "@/lib/prisma";

interface Body {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  designation: string;
  barNumber: string;
  licenseState: string;
  yearsOfExperience: number;
  name: string;
  lawFirmName: string;
  lawFirmAddress: string;
  lawFirmPhoneNumber: string;
  lawFirmEmail: string;
}

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  trustedOrigins: [
    process.env.ALLOWED_ORIGIN_DEVELOPMENT || "http://localhost:3000",
    process.env.ALLOWED_ORIGIN_PRODUCTION || "http://3.145.64.237:3000",
  ],
  user: {
    additionalFields: {
      designation: {
        type: "string",
        required: true,
        defaultValue: "lawyer",
      },
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      const body = ctx.body as Body;

      if (ctx.path.startsWith("/sign-up/email")) {
        // Ensure userId exists
        const userId = ctx.context.newSession?.session.userId;
        if (!userId) {
          console.error("User ID is missing, cannot create profile");
          return;
        }

        try {
          if (body.designation === "lawyer") {
            // Use a transaction to ensure both the law firm and lawyer profile are created together
            await prisma.$transaction(async (tx) => {
              // Create a new law firm
              const newLawFirm = await tx.lawFirm.create({
                data: {
                  name: body.lawFirmName,
                  address: body.lawFirmAddress,
                  phoneNumber: body.lawFirmPhoneNumber,
                  email: body.lawFirmEmail,
                },
              });

              // Create lawyer profile with law firm association
              await tx.lawyer.create({
                data: {
                  barNumber: body.barNumber,
                  licenseState: body.licenseState,
                  yearsOfExperience: body.yearsOfExperience,
                  lawFirmId: newLawFirm.lawFirmId,
                  userId: userId,
                },
              });
            });
          } else if (body.designation === "client") {
            const existingClient = await prisma.client.findUnique({
              where: { email: body.email },
            });

            if (existingClient) {
              await prisma.$transaction(async (tx) => {
                await tx.client.update({
                  where: { clientId: existingClient.clientId },
                  data: {
                    isVerified: true,
                    userId: userId,
                  },
                });
              });
            } else {
              console.log("Creating new client", {
                name: body.name,
                email: body.email,
                isVerified: true,
                userId: userId,
              });

              // Use a transaction to ensure the client is created properly
              await prisma.$transaction(async (tx) => {
                await tx.client.create({
                  data: {
                    name: body.name,
                    email: body.email,
                    isVerified: true,
                    user: {
                      connect: { id: userId },
                    },
                  },
                });
              });
            }
          }
        } catch (error) {
          // Safe error logging - avoid passing the entire error object directly
          console.error("Error during profile creation, cleaning up user");

          // Log the error message safely
          if (error instanceof Error) {
            console.error("Error message:", error.message);

            // Check if the error is a unique constraint violation
            if (
              error.message.includes("P2002") &&
              error.message.includes("email")
            ) {
              console.error("Law firm with this email already exists");
            }
          } else {
            console.error("Unknown error type");
          }

          try {
            // Clean up the user regardless of the error type
            console.log("Cleaning up user with ID:", userId);

            // Delete all sessions for the user
            await prisma.session.deleteMany({
              where: { userId },
            });
            console.log("Sessions deleted");

            // Delete all accounts for the user
            await prisma.account.deleteMany({
              where: { userId },
            });
            console.log("Accounts deleted");

            // Delete the user itself
            await prisma.user.delete({
              where: { id: userId },
            });
            console.log("User cleanup successful");

            // Throw an appropriate error based on the error type
            if (
              error instanceof Error &&
              error.message.includes("P2002") &&
              error.message.includes("email")
            ) {
              throw new Error(
                "A law firm with this email already exists. Please use a different email address."
              );
            } else {
              throw new Error("Registration failed. Please try again.");
            }
          } catch (cleanupError) {
            console.error("Error during user cleanup");
            if (cleanupError instanceof Error) {
              console.error("Cleanup error message:", cleanupError.message);
            }

            throw new Error("Registration failed. Please contact support.");
          }
        }
      }
    }),
  },
});
