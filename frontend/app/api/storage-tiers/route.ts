import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

// Schema for storage tier validation
const storageTierSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  limitGB: z.number().positive(),
});

// Initialize default storage tiers
async function initializeDefaultTiers() {
  const defaultTiers = [
    { name: "FREE", description: "Free tier with basic storage", limitGB: 5 },
    {
      name: "PREMIUM",
      description: "Premium tier with expanded storage",
      limitGB: 20,
    },
    {
      name: "BUSINESS",
      description: "Business tier with extensive storage",
      limitGB: 50,
    },
  ];

  for (const tier of defaultTiers) {
    await prisma.storageTier.upsert({
      where: { name: tier.name },
      update: {}, // Don't update if exists
      create: tier,
    });
  }
}

// GET endpoint to retrieve all storage tiers
export async function GET(req: Request) {
  try {
    // Ensure default tiers exist
    await initializeDefaultTiers();

    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Check if user has admin privileges (optional)
    if (
      session.user.designation !== "admin" &&
      session.user.designation !== "orgAdmin"
    ) {
      // Non-admin users can only see the tiers, not modify them
      const tiers = await prisma.storageTier.findMany({
        orderBy: { limitGB: "asc" },
      });
      return NextResponse.json(tiers);
    }

    // Admin users can see all details
    const tiers = await prisma.storageTier.findMany({
      orderBy: { limitGB: "asc" },
    });

    return NextResponse.json(tiers);
  } catch (error) {
    console.error("Error fetching storage tiers:", error);
    return NextResponse.json(
      { error: "Failed to fetch storage tiers" },
      { status: 500 }
    );
  }
}

// POST endpoint to create a new storage tier (admin only)
export async function POST(req: Request) {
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

    // Only admin users can create new tiers
    if (
      session.user.designation !== "admin" &&
      session.user.designation !== "orgAdmin"
    ) {
      return NextResponse.json(
        { error: "Admin privileges required" },
        { status: 403 }
      );
    }

    const body = await req.json();

    // Validate input
    const validationResult = storageTierSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.format() },
        { status: 400 }
      );
    }

    // Create new tier
    const tier = await prisma.storageTier.create({
      data: {
        name: body.name,
        description: body.description || "",
        limitGB: body.limitGB,
      },
    });

    return NextResponse.json(tier);
  } catch (error) {
    console.error("Error creating storage tier:", error);
    return NextResponse.json(
      { error: "Failed to create storage tier" },
      { status: 500 }
    );
  }
}

// DELETE endpoint to remove a storage tier (admin only)
export async function DELETE(req: Request) {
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

    // Only admin users can delete tiers
    if (
      session.user.designation !== "admin" &&
      session.user.designation !== "orgAdmin"
    ) {
      return NextResponse.json(
        { error: "Admin privileges required" },
        { status: 403 }
      );
    }

    const url = new URL(req.url);
    const tierId = url.searchParams.get("id");

    if (!tierId) {
      return NextResponse.json(
        { error: "Storage tier ID is required" },
        { status: 400 }
      );
    }

    // Check if this is a default tier
    const tier = await prisma.storageTier.findUnique({
      where: { id: tierId },
    });

    if (tier && ["FREE", "PREMIUM", "BUSINESS"].includes(tier.name)) {
      return NextResponse.json(
        { error: "Cannot delete default storage tiers" },
        { status: 400 }
      );
    }

    // Delete tier
    await prisma.storageTier.delete({
      where: { id: tierId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting storage tier:", error);
    return NextResponse.json(
      { error: "Failed to delete storage tier" },
      { status: 500 }
    );
  }
}
