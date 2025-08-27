import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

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

    // Get the current user's lawyer profile to determine organization or law firm
    const currentLawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    if (!currentLawyer) {
      return NextResponse.json(
        { message: "No lawyer profile found for this user" },
        { status: 404 }
      );
    }

    let lawyers = [];

    if (currentLawyer.lawFirm?.organizationId) {
      // Case 1: Law firm is part of an organization - fetch all lawyers from all law firms in this organization
      const lawFirmsWithLawyers = await prisma.lawFirm.findMany({
        where: {
          organizationId: currentLawyer.lawFirm.organizationId,
        },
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
      });

      lawyers = lawFirmsWithLawyers.map((lawFirm) => ({
        lawFirmId: lawFirm.lawFirmId,
        lawFirmName: lawFirm.name || "Unnamed Law Firm",
        lawyers: lawFirm.lawyers,
      }));
    } else {
      // Case 2: Law firm is not part of any organization - just return lawyers from this law firm
      const lawFirmWithLawyers = await prisma.lawFirm.findUnique({
        where: {
          lawFirmId: currentLawyer.lawFirmId,
        },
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
      });

      if (!lawFirmWithLawyers) {
        return NextResponse.json(
          { message: "Law firm not found" },
          { status: 404 }
        );
      }

      lawyers = [
        {
          lawFirmId: lawFirmWithLawyers.lawFirmId,
          lawFirmName: lawFirmWithLawyers.name || "Unnamed Law Firm",
          lawyers: lawFirmWithLawyers.lawyers,
        },
      ];
    }

    return NextResponse.json({
      lawyers: lawyers.flatMap((group) => group.lawyers), // Keep backward compatibility with existing code
      groupedLawyers: lawyers, // New field with grouped data
    });
  } catch (error) {
    console.error("Failed to fetch organization lawyers:", error);
    return NextResponse.json(
      { message: "Error fetching organization lawyers" },
      { status: 500 }
    );
  }
}
