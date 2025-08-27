import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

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

    const caseClients = await prisma.caseClientRelation.findMany({
      where: {
        caseId: parseInt(caseId),
      },
      include: {
        client: {
          select: {
            clientId: true,
            name: true,
            email: true,
            isVerified: true,
          },
        },
      },
    });

    return NextResponse.json({
      clients: caseClients.map((relation) => relation.client),
    });
  } catch (error) {
    console.error("Error fetching case clients:", error);
    return NextResponse.json(
      { message: "Error fetching case clients" },
      { status: 500 }
    );
  }
}
