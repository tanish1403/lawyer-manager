import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ invitationId: string }> }
) {
  try {
    const { invitationId } = await params;
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get invitation details
    const invitation = await prisma.invitation.findUnique({
      where: { id: invitationId },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
            logo: true,
          },
        },
      },
    });

    if (!invitation) {
      return NextResponse.json(
        { message: "Invitation not found" },
        { status: 404 }
      );
    }

    // Check if the invitation is for the current user
    if (invitation.email !== session.user.email) {
      return NextResponse.json(
        { message: "This invitation is not for you" },
        { status: 403 }
      );
    }

    return NextResponse.json({ data: invitation });
  } catch (error) {
    console.error("Failed to get invitation details:", error);
    return NextResponse.json(
      { error: "Failed to get invitation details" },
      { status: 500 }
    );
  }
}
