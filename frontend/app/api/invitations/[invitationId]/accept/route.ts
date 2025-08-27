import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ invitationId: string }> }
) {
  try {
    console.log("Starting invitation acceptance process");
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    console.log(
      "Session check:",
      session ? "Authenticated" : "Unauthenticated"
    );
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { invitationId } = await params;
    console.log("Processing invitation ID:", invitationId);

    // Find the invitation
    console.log("Fetching invitation details");
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      include: {
        organization: true,
      },
    });

    console.log("Invitation found:", invitation ? "Yes" : "No");
    if (!invitation) {
      return NextResponse.json(
        { message: "Invitation not found" },
        { status: 404 }
      );
    }

    // Check if invitation is expired
    const isExpired = new Date() > invitation.expiresAt;
    console.log("Invitation expired check:", isExpired);
    if (isExpired) {
      return NextResponse.json(
        { message: "Invitation has expired" },
        { status: 400 }
      );
    }

    // Check if invitation is already accepted
    console.log("Invitation status:", invitation.status);
    if (invitation.status !== "pending") {
      return NextResponse.json(
        { message: `Invitation is already ${invitation.status}` },
        { status: 400 }
      );
    }

    // Get the lawyer for the current user
    console.log("Fetching lawyer profile for user:", session.user.id);
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    console.log("Lawyer profile found:", lawyer ? "Yes" : "No");
    if (!lawyer) {
      return NextResponse.json(
        { message: "You must be a lawyer to accept this invitation" },
        { status: 403 }
      );
    }

    // Process the invitation based on whether it's for a new law firm or existing one
    let lawFirmId: number;

    if (invitation.lawFirmName) {
      console.log("Creating new law firm:", invitation.lawFirmName);
      // This is an invitation to create a new law firm

      // Use a transaction to ensure both law firm creation and lawyer update succeed together
      const newLawFirm = await prisma.$transaction(async (tx) => {
        // Create the new law firm
        const lawFirm = await tx.lawFirm.create({
          data: {
            name: invitation.lawFirmName,
            address: invitation.lawFirmAddress || "",
            phoneNumber: invitation.lawFirmPhone || "",
            email: invitation.lawFirmEmail || "",
            organizationId: invitation.organizationId,
          },
        });

        // Update the lawyer's law firm association
        await tx.lawyer.update({
          where: { lawyerId: lawyer.lawyerId },
          data: { lawFirmId: lawFirm.lawFirmId },
        });

        return lawFirm;
      });

      console.log("New law firm created with ID:", newLawFirm.lawFirmId);
      lawFirmId = newLawFirm.lawFirmId;
    } else if (lawyer.lawFirm) {
      console.log("Associating existing law firm with organization");
      console.log("lawyer.lawFirm.lawFirmId", lawyer.lawFirm.lawFirmId);
      console.log(
        "Full law firm object:",
        JSON.stringify(lawyer.lawFirm, null, 2)
      );

      // Check if law firm already has an organization
      if (lawyer.lawFirm.organizationId) {
        console.log(
          "Law firm already has an organization:",
          lawyer.lawFirm.organizationId
        );
        // If the organizations are different, handle this case
        if (lawyer.lawFirm.organizationId !== invitation.organizationId) {
          return NextResponse.json(
            {
              message:
                "Your law firm is already associated with a different organization",
            },
            { status: 400 }
          );
        } else {
          // Law firm is already part of this organization, which is fine
          console.log("Law firm is already part of this organization");
        }
      } else {
        // Only update if there's no organization yet
        console.log("Updating law firm to associate with organization");
        console.log("lawyer.lawFirm.lawFirmId", lawyer.lawFirm.lawFirmId);
        console.log("invitation.organizationId", invitation.organizationId);

        try {
          // Perform update with more direct error handling and using a transaction
          await prisma.$transaction(async (tx) => {
            const result = await tx.lawFirm.update({
              where: { lawFirmId: lawyer.lawFirm.lawFirmId },
              data: { organizationId: invitation.organizationId },
            });
            console.log("Law firm successfully updated:", result.lawFirmId);
          });
        } catch (updateError) {
          // Use simpler error message to avoid source map issues
          console.log("Error updating law firm to organization");

          // Handle specific Prisma errors if needed
          if (updateError instanceof Error) {
            console.log("Error message:", updateError.message);
          }

          return NextResponse.json(
            {
              message:
                "Failed to update law firm. It may already be associated with an organization.",
            },
            { status: 500 }
          );
        }
      }

      lawFirmId = lawyer.lawFirm.lawFirmId;
      console.log("Using existing law firm ID:", lawFirmId);
    } else {
      console.log("No law firm available for this invitation");
      return NextResponse.json(
        { message: "You need to have a law firm to accept this invitation" },
        { status: 400 }
      );
    }

    // Update invitation status to accepted and link it to the law firm
    console.log("Updating invitation status to accepted");
    await prisma.$transaction(async (tx) => {
      await tx.invitation.update({
        where: { id: invitationId },
        data: {
          status: "accepted",
          lawFirmId: lawFirmId,
        },
      });
    });

    console.log("Invitation acceptance completed successfully");
    return NextResponse.json({
      success: true,
      message: `You have joined ${invitation.organization.name}`,
    });
  } catch (error) {
    console.log("Failed to accept invitation");

    // Simplified error handling to avoid source map issues
    if (error instanceof Error) {
      console.log("Error message:", error.message);
    }

    return NextResponse.json(
      { error: "Failed to accept invitation" },
      { status: 500 }
    );
  }
}
