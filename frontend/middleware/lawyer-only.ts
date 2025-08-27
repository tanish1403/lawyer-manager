import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function lawyerOnlyMiddleware(req: Request) {
  const session = await auth.api.getSession({
    query: { disableCookieCache: true },
    headers: req.headers,
  });

  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: { Lawyer: true },
  });

  if (!user || user.designation !== "lawyer" || !user.Lawyer) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.next();
}
