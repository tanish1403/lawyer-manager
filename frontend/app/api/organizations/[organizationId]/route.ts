import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// Get organization by ID with details (law firms and invitations)
export async function GET(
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

    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        lawFirms: {
          include: {
            lawyers: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    image: true,
                  },
                },
              },
            },
          },
        },
        invitations: true,
      },
    });

    if (!organization) {
      return NextResponse.json(
        { message: "Organization not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: organization });
  } catch (error) {
    console.error("Failed to get organization details:", error);
    return NextResponse.json(
      { error: "Failed to get organization details" },
      { status: 500 }
    );
  }
}

// Delete organization by ID
export async function DELETE(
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

    // Find the lawyer associated with the current user
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: {
        lawFirm: true,
      },
    });

    console.log(lawyer);

    // Check if the lawyer is part of a lawFirm that belongs to this organization
    if (
      !lawyer ||
      !lawyer.lawFirm ||
      lawyer.lawFirm.organizationId !== organizationId
    ) {
      return NextResponse.json(
        { message: "Unauthorized to delete this organization" },
        { status: 403 }
      );
    }

    // Delete the organization
    await prisma.organization.delete({
      where: { id: organizationId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete organization:", error);
    return NextResponse.json(
      { error: "Failed to delete organization" },
      { status: 500 }
    );
  }
}
