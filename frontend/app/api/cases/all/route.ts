import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const currentLawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    if (!currentLawyer) {
      return NextResponse.json(
        { message: "Lawyer profile not found" },
        { status: 404 }
      );
    }

    let cases = [];

    if (currentLawyer.lawFirm?.organizationId) {
      const lawFirmsInOrg = await prisma.lawFirm.findMany({
        where: { organizationId: currentLawyer.lawFirm.organizationId },
        select: { lawFirmId: true },
      });

      const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);

      cases = await prisma.case.findMany({
        where: {
          OR: [
            {
              caseLawFirmRelations: {
                some: {
                  lawFirmId: { in: lawFirmIds },
                },
              },
            },
            {
              caseLawyerRelations: {
                some: {
                  lawyer: {
                    lawFirmId: { in: lawFirmIds },
                  },
                },
              },
            },
          ],
        },
        include: {
          caseLawFirmRelations: {
            include: {
              lawFirm: { select: { name: true, lawFirmId: true } },
            },
          },
          caseLawyerRelations: {
            include: {
              lawyer: {
                include: {
                  lawFirm: { select: { name: true, lawFirmId: true } },
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
      });
    } else {
      cases = await prisma.case.findMany({
        where: {
          OR: [
            {
              caseLawFirmRelations: {
                some: {
                  lawFirmId: currentLawyer.lawFirmId,
                },
              },
            },
            {
              caseLawyerRelations: {
                some: {
                  lawyer: {
                    lawFirmId: currentLawyer.lawFirmId,
                  },
                },
              },
            },
          ],
        },
        include: {
          caseLawFirmRelations: {
            include: {
              lawFirm: { select: { name: true, lawFirmId: true } },
            },
          },
          caseLawyerRelations: {
            include: {
              lawyer: {
                include: {
                  lawFirm: { select: { name: true, lawFirmId: true } },
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
      });
    }

    const groupedCases: Record<number, any> = {};

    cases.forEach((caseItem) => {
      caseItem.caseLawFirmRelations.forEach((relation) => {
        const lawFirmId = relation.lawFirm.lawFirmId;
        const lawFirmName = relation.lawFirm.name || "Unnamed Law Firm";

        if (!groupedCases[lawFirmId]) {
          groupedCases[lawFirmId] = {
            lawFirmId: lawFirmId,
            lawFirmName: lawFirmName,
            cases: [],
          };
        }

        const alreadyAdded = groupedCases[lawFirmId].cases.some(
          (c: any) => c.caseId === caseItem.caseId
        );

        if (!alreadyAdded) {
          groupedCases[lawFirmId].cases.push({
            caseId: caseItem.caseId,
            caseTitle: caseItem.caseTitle,
          });
        }
      });
    });

    cases.forEach((caseItem) => {
      if (
        caseItem.caseLawFirmRelations.length === 0 &&
        caseItem.caseLawyerRelations.length > 0
      ) {
        const lawFirm = caseItem.caseLawyerRelations[0].lawyer.lawFirm;
        const lawFirmId = lawFirm.lawFirmId;
        const lawFirmName = lawFirm.name || "Unnamed Law Firm";

        if (!groupedCases[lawFirmId]) {
          groupedCases[lawFirmId] = {
            lawFirmId: lawFirmId,
            lawFirmName: lawFirmName,
            cases: [],
          };
        }

        const alreadyAdded = groupedCases[lawFirmId].cases.some(
          (c: any) => c.caseId === caseItem.caseId
        );

        if (!alreadyAdded) {
          groupedCases[lawFirmId].cases.push({
            caseId: caseItem.caseId,
            caseTitle: caseItem.caseTitle,
          });
        }
      }
    });

    const response = {
      cases: cases.map((c) => ({ caseId: c.caseId, caseTitle: c.caseTitle })),
      groupedCases: Object.values(groupedCases),
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error("Error fetching cases:", error);
    return NextResponse.json(
      { message: "Error fetching cases" },
      { status: 500 }
    );
  }
}
