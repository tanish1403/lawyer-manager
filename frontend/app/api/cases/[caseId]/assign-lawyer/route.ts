import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = parseInt((await params).caseId);
    const { lawyerId } = await req.json();

    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Check if the relation already exists
    const existingRelation = await prisma.caseLawyerRelation.findUnique({
      where: {
        caseId_lawyerId: {
          caseId,
          lawyerId,
        },
      },
    });

    if (existingRelation) {
      return NextResponse.json(
        { message: "Lawyer is already assigned to this case" },
        { status: 400 }
      );
    }

    // Get the law firm ID for the lawyer being assigned
    const lawyer = await prisma.lawyer.findUnique({
      where: { lawyerId },
      select: { lawFirmId: true },
    });

    if (!lawyer || !lawyer.lawFirmId) {
      return NextResponse.json(
        { message: "Lawyer not found or not associated with a law firm" },
        { status: 404 }
      );
    }

    // In a transaction, create both relations if needed
    const result = await prisma.$transaction(async (tx) => {
      // Create lawyer relation
      const relation = await tx.caseLawyerRelation.create({
        data: {
          caseId,
          lawyerId,
        },
        include: {
          lawyer: {
            include: {
              user: true,
              lawFirm: true,
            },
          },
        },
      });

      // Check if the case is already associated with the lawyer's law firm
      const existingLawFirmRelation = await tx.caseLawFirmRelation.findUnique({
        where: {
          caseId_lawFirmId: {
            caseId,
            lawFirmId: lawyer.lawFirmId,
          },
        },
      });

      // If not, create the law firm relation too
      if (!existingLawFirmRelation) {
        await tx.caseLawFirmRelation.create({
          data: {
            caseId,
            lawFirmId: lawyer.lawFirmId,
          },
        });
      }

      return relation;
    });

    return NextResponse.json({ relation: result });
  } catch (error) {
    console.error("Error assigning lawyer to case:", error);
    return NextResponse.json(
      { message: "Error assigning lawyer to case" },
      { status: 500 }
    );
  }
}
