import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface IntakeFormData {
  pendingToken: string;
  status?: string;
  submittedAt?: string;
  [key: string]: unknown;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const { token, formData } = await req.json();

    const caseId = (await params).caseId;

    const case_ = await prisma.case.findUnique({
      where: { caseId: parseInt(caseId) },
      select: { caseIntakeFormData: true },
    });

    if (!case_ || !case_.caseIntakeFormData) {
      return NextResponse.json({ message: "Invalid token" }, { status: 400 });
    }

    const intakeData = case_.caseIntakeFormData as IntakeFormData;

    if (intakeData.pendingToken !== token) {
      return NextResponse.json({ message: "Invalid token" }, { status: 400 });
    }

    // Update case with submitted form data
    await prisma.case.update({
      where: { caseId: parseInt(caseId) },
      data: {
        caseIntakeFormData: {
          ...formData,
          submittedAt: new Date().toISOString(),
          status: "completed",
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error submitting form:", error);
    return NextResponse.json(
      { message: "Error submitting form" },
      { status: 500 }
    );
  }
}
