/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const createContactSchema = z.object({
  name: z.string(),
  email: z.string().email(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = parseInt((await params).caseId);
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data = createContactSchema.parse(body);

    const case_ = await prisma.case.findUnique({
      where: { caseId },
      select: { caseContacts: true },
    });

    const existingContacts = (case_?.caseContacts as any[]) || [];

    // Check if contact with same email already exists
    if (existingContacts.some((contact: any) => contact.email === data.email)) {
      return NextResponse.json(
        { message: "Contact with this email already exists" },
        { status: 400 }
      );
    }

    const updatedCase = await prisma.case.update({
      where: { caseId },
      data: {
        caseContacts: [
          ...existingContacts,
          {
            name: data.name,
            email: data.email,
            createdAt: new Date().toISOString(),
          },
        ],
      },
      select: {
        caseContacts: true,
      },
    });

    return NextResponse.json(
      {
        contact: (updatedCase.caseContacts as any[]).at(-1),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Invalid input", errors: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "Error creating contact" },
      { status: 500 }
    );
  }
}
