import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import PDFDocument from "pdfkit";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = (await params).caseId;
    const case_ = await prisma.case.findUnique({
      where: { caseId: parseInt(caseId) },
      select: { caseIntakeFormData: true },
    });

    if (!case_?.caseIntakeFormData) {
      return NextResponse.json(
        { message: "No form data found" },
        { status: 404 }
      );
    }

    const doc = new PDFDocument();
    const buffers: Buffer[] = [];

    doc.on("data", buffers.push.bind(buffers));
    doc.on("end", () => {
      const pdfData = Buffer.concat(buffers);
      return new Response(pdfData, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": "attachment; filename=intake-form.pdf",
        },
      });
    });

    // Generate PDF content
    doc.fontSize(20).text("Intake Form Data", { align: "center" });
    doc.moveDown();

    Object.entries(case_.caseIntakeFormData).forEach(([key, value]) => {
      doc.fontSize(12).text(`${key}:`);
      doc.fontSize(10).text(JSON.stringify(value, null, 2));
      doc.moveDown();
    });

    doc.end();
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { message: "Error generating PDF" },
      { status: 500 }
    );
  }
}
