import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

// Add this type definition before the function
type AccessCondition =
  | { caseCreatedById: string }
  | { caseLawyerRelations: { some: { lawyer: { userId: string } } } }
  | {
      caseLawFirmRelations: { some: { lawFirmId: number | { in: number[] } } };
    };

export async function GET(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = (await params).caseId;
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Find current user's lawyer profile to get their law firm
    const currentLawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      select: {
        lawFirmId: true,
        lawFirm: { select: { organizationId: true } },
      },
    });

    // Build the query conditions for case access
    const accessConditions: AccessCondition[] = [
      // User created the case
      { caseCreatedById: session.user.id },
      // User is assigned to the case as a lawyer
      {
        caseLawyerRelations: {
          some: {
            lawyer: { userId: session.user.id },
          },
        },
      },
    ];

    // If the user is part of a law firm, they can access cases from their firm
    if (currentLawyer?.lawFirmId) {
      accessConditions.push({
        caseLawFirmRelations: {
          some: { lawFirmId: currentLawyer.lawFirmId },
        },
      });

      // If the law firm is part of an organization, they can access cases from all firms in the org
      if (currentLawyer.lawFirm?.organizationId) {
        const lawFirmsInOrg = await prisma.lawFirm.findMany({
          where: { organizationId: currentLawyer.lawFirm.organizationId },
          select: { lawFirmId: true },
        });

        const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);
        accessConditions.push({
          caseLawFirmRelations: {
            some: { lawFirmId: { in: lawFirmIds } },
          },
        });
      }
    }

    const case_ = await prisma.case.findFirst({
      where: {
        caseId: parseInt(caseId),
        OR: accessConditions,
      },
      include: {
        caseLawFirmRelations: {
          include: {
            lawFirm: true,
          },
        },
        caseClientRelations: {
          include: {
            client: true,
          },
        },
        caseCreatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
        caseLawyerRelations: {
          include: {
            lawyer: {
              select: {
                barNumber: true,
                licenseState: true,
                yearsOfExperience: true,
                user: {
                  select: {
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!case_) {
      return NextResponse.json({ message: "Case not found" }, { status: 404 });
    }

    return NextResponse.json({ case: case_ });
  } catch (error) {
    console.error("Error fetching case:", error);
    return NextResponse.json(
      { message: "Error fetching case" },
      { status: 500 }
    );
  }
}
