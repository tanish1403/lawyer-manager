import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

// Create organization
export async function POST(req: Request) {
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

    const { name, slug } = await req.json();

    // Get lawFirmId from the user's Lawyer relationship
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      select: { lawFirmId: true },
    });

    // Check if the law firm is already part of an organization
    if (lawyer?.lawFirmId) {
      const lawFirm = await prisma.lawFirm.findUnique({
        where: { lawFirmId: lawyer.lawFirmId },
        select: { organizationId: true },
      });

      if (lawFirm?.organizationId) {
        return NextResponse.json(
          { error: "Law firm is already part of an organization" },
          { status: 400 }
        );
      }
    }

    // Create organization, update law firm, and change user designation in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // First create the organization
      const organization = await tx.organization.create({
        data: {
          name,
          slug,
          createdAt: new Date(),
        },
      });

      // Then update the existing law firm to connect it to the organization if lawyer exists
      let updatedLawFirm = null;
      if (lawyer?.lawFirmId) {
        updatedLawFirm = await tx.lawFirm.update({
          where: { lawFirmId: lawyer.lawFirmId },
          data: {
            organizationId: organization.id,
          },
        });
      }

      // Update the user's designation to orgAdmin
      const updatedUser = await tx.user.update({
        where: { id: session.user.id },
        data: {
          designation: "orgAdmin",
        },
      });

      return { organization, lawFirm: updatedLawFirm, user: updatedUser };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Failed to create organization:", error);
    return NextResponse.json(
      { error: "Failed to create organization" },
      { status: 500 }
    );
  }
}

// Get organization details from user's session
export async function GET(req: Request) {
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

    // Get lawyer details for the current user
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      select: { lawFirmId: true },
    });

    // If no lawyer found, return organization with empty lawFirms array
    if (!lawyer || !lawyer.lawFirmId) {
      return NextResponse.json({
        data: {
          lawFirms: [],
        },
      });
    }

    // Get law firm details
    const lawFirm = await prisma.lawFirm.findUnique({
      where: { lawFirmId: lawyer.lawFirmId },
      select: { organizationId: true },
    });

    // If no organization associated with the law firm, return with empty lawFirms array
    if (!lawFirm || !lawFirm.organizationId) {
      return NextResponse.json({
        data: {
          lawFirms: [],
        },
      });
    }

    // Get organization details with all associated law firms
    const organization = await prisma.organization.findUnique({
      where: { id: lawFirm.organizationId },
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
      },
    });

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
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
