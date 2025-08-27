import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = parseInt((await params).caseId);
    const { lawFirmId } = await req.json();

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
    const existingRelation = await prisma.caseLawFirmRelation.findUnique({
      where: {
        caseId_lawFirmId: {
          caseId,
          lawFirmId,
        },
      },
    });

    if (existingRelation) {
      return NextResponse.json(
        { message: "Law firm is already assigned to this case" },
        { status: 400 }
      );
    }

    // Create relation
    const relation = await prisma.caseLawFirmRelation.create({
      data: {
        caseId,
        lawFirmId,
      },
      include: {
        lawFirm: true,
      },
    });

    return NextResponse.json({ relation });
  } catch (error) {
    console.error("Error assigning law firm to case:", error);
    return NextResponse.json(
      { message: "Error assigning law firm to case" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = parseInt((await params).caseId);
    const url = new URL(req.url);
    const lawFirmId = parseInt(url.searchParams.get("lawFirmId") || "0");

    if (!lawFirmId) {
      return NextResponse.json(
        { message: "Law firm ID is required" },
        { status: 400 }
      );
    }

    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Delete the relation
    await prisma.caseLawFirmRelation.delete({
      where: {
        caseId_lawFirmId: {
          caseId,
          lawFirmId,
        },
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing law firm from case:", error);
    return NextResponse.json(
      { message: "Error removing law firm from case" },
      { status: 500 }
    );
  }
}
