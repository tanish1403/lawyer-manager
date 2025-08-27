import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const caseId = parseInt((await params).caseId);
    if (isNaN(caseId)) {
      return NextResponse.json({ message: "Invalid case ID" }, { status: 400 });
    }

    // Get the timeline for the case
    const timeline = await prisma.timeline.findUnique({
      where: { caseId },
      include: {
        timelineItems: {
          orderBy: { timelineItemNumber: "asc" },
        },
      },
    });

    if (!timeline) {
      return NextResponse.json(
        { message: "Timeline not found for this case" },
        { status: 404 }
      );
    }

    return NextResponse.json({ timelineItems: timeline.timelineItems });
  } catch (error) {
    console.error("Error fetching timeline items:", error);
    return NextResponse.json(
      { message: "Error fetching timeline items" },
      { status: 500 }
    );
  }
}
