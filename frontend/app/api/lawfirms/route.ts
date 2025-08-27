import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const lawFirms = await prisma.lawFirm.findMany({
      select: {
        lawFirmId: true,
        name: true,
        email: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ lawFirms });
  } catch (error) {
    console.error("Error fetching law firms:", error);
    return NextResponse.json(
      { message: "Error fetching law firms" },
      { status: 500 }
    );
  }
}
