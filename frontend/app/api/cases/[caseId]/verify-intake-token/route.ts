import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const { token } = await req.json();
    const caseId = (await params).caseId;
    const case_ = await prisma.case.findUnique({
      where: { caseId: parseInt(caseId) },
      select: {
        caseIntakeFormData: true,
      },
    });

    if (!case_ || !case_.caseIntakeFormData) {
      return NextResponse.json({ message: "Invalid token" }, { status: 400 });
    }

    interface IntakeFormData {
      pendingToken: string;
      [key: string]: unknown;
    }

    const intakeData = case_.caseIntakeFormData as IntakeFormData;

    if (intakeData.pendingToken !== token) {
      return NextResponse.json({ message: "Invalid token" }, { status: 400 });
    }

    // Fetch template data
    // const template = await prisma.intakeFormTemplate.findFirst({
    //   where: { templateId: parseInt(case_.caseFormTemplate || "0") },
    // });

    return NextResponse.json({
      verified: true,
      // template: template?.fields || [],
    });
  } catch (error) {
    console.error("Error verifying token:", error);
    return NextResponse.json(
      { message: "Error verifying token" },
      { status: 500 }
    );
  }
}

(() => {})();
