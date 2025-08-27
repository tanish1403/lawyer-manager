import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ organizationId: string }> }
) {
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

    const { organizationId } = await params;

    // Check if user is part of this organization
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    if (
      !lawyer ||
      !lawyer.lawFirm ||
      lawyer.lawFirm.organizationId !== organizationId
    ) {
      return NextResponse.json(
        {
          message:
            "You don't have permission to view invitations for this organization",
        },
        { status: 403 }
      );
    }

    // Get invitations for this organization
    const invitations = await prisma.invitation.findMany({
      where: { organizationId },
      orderBy: { expiresAt: "desc" },
    });

    return NextResponse.json({ invitations });
  } catch (error) {
    console.error("Failed to get invitations:", error);
    return NextResponse.json(
      { error: "Failed to get invitations" },
      { status: 500 }
    );
  }
}
