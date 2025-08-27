import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const formTemplateSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  fields: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      label: z.string(),
      required: z.boolean(),
      options: z.array(z.string()).optional(),
    })
  ),
  category: z.string(),
  isDefault: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const data = formTemplateSchema.parse(body);

    const template = await prisma.intakeFormTemplate.create({
      data: {
        name: data.name,
        description: data.description,
        fields: data.fields,
        category: data.category,
        isDefault: data.isDefault || false,
      },
    });

    return NextResponse.json(template);
  } catch (error) {
    console.error("Error creating template:", error);
    return NextResponse.json(
      { message: "Error creating template" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const templates = await prisma.intakeFormTemplate.findMany();
    return NextResponse.json(templates);
  } catch (error) {
    console.error("Error fetching templates:", error);
    return NextResponse.json(
      { message: "Error fetching templates" },
      { status: 500 }
    );
  }
}
