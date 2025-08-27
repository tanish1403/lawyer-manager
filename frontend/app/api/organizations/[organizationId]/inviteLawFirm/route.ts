import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ organizationId: string }> }
) {
  try {
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { organizationId } = await params;
    const { role, lawFirmName, lawFirmAddress, lawFirmPhone, lawFirmEmail } =
      await req.json();

    // Check if organization exists
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found" },
        { status: 404 }
      );
    }

    // Find if the inviter is part of this organization
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    if (
      !lawyer ||
      !lawyer.lawFirm ||
      lawyer.lawFirm.organizationId !== organizationId
    ) {
      return NextResponse.json(
        { message: "You don't have permission to invite to this organization" },
        { status: 403 }
      );
    }

    // For existing law firms, check if a law firm with this email already exists
    if (!lawFirmName) {
      // This is an invitation to an existing law firm
      const existingLawFirm = await prisma.lawFirm.findUnique({
        where: { email: lawFirmEmail },
      });

      if (!existingLawFirm) {
        return NextResponse.json(
          { message: "No law firm found with this email address" },
          { status: 404 }
        );
      }

      // Check if this law firm already belongs to an organization
      if (existingLawFirm.organizationId) {
        return NextResponse.json(
          { message: "This law firm already belongs to an organization" },
          { status: 400 }
        );
      }
    }

    // Create invitation with an expiration date (30 days from now)
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 30);

    const invitation = await prisma.invitation.create({
      data: {
        organizationId,
        email: lawFirmEmail,
        role: role || "member",
        status: "pending",
        expiresAt: expirationDate,
        inviterId: session.user.id,
        lawFirmName,
        lawFirmAddress,
        lawFirmPhone,
        lawFirmEmail,
      },
    });

    // Here you would typically send an email with the invitation link to the law firm email
    // For the sake of this example, we'll just return the invitation

    return NextResponse.json({
      invitation: {
        ...invitation,
        expiresAt: invitation.expiresAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("Failed to create invitation:", error);
    return NextResponse.json(
      { error: "Failed to create invitation" },
      { status: 500 }
    );
  }
}
