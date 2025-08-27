import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { CalendarEvent } from "@prisma/client";

// Schema for event validation
const eventSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  start: z.number(), // Timestamp in milliseconds
  end: z.number(), // Timestamp in milliseconds
  color: z.string().default("#3174ad"),
  eventType: z.string().default("meeting"),
  visibleToTeam: z.boolean().default(false),
});

// GET all events for the current user
export async function GET(req: Request) {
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

    const { searchParams } = new URL(req.url);
    const view = searchParams.get("view") || "my"; // my, team, organization
    const lawFirmId = searchParams.get("lawFirmId")
      ? parseInt(searchParams.get("lawFirmId")!)
      : null;

    let events: CalendarEvent[] = [];

    if (view === "my") {
      // My Calendar - only fetch the user's events
      events = await prisma.calendarEvent.findMany({
        where: {
          userId: session.user.id,
        },
      });
    } else if (view === "team") {
      // Team Calendar - fetch all visible team events

      // First, get the current user's lawyer profile to find their lawFirmId
      const currentLawyer = await prisma.lawyer.findUnique({
        where: {
          userId: session.user.id,
        },
        select: {
          lawyerId: true,
          lawFirmId: true,
        },
      });

      if (currentLawyer?.lawFirmId) {
        // Find all lawyers in the same law firm
        const lawFirmLawyers = await prisma.lawyer.findMany({
          where: {
            lawFirmId: currentLawyer.lawFirmId,
          },
          select: {
            lawyerId: true,
            userId: true,
          },
        });

        // Get array of all lawyer IDs in the firm
        const lawFirmLawyerIds = lawFirmLawyers.map(
          (lawyer) => lawyer.lawyerId
        );

        // Get array of userIds (excluding current user)
        const teamUserIds = lawFirmLawyers
          .filter((lawyer) => lawyer.userId !== session.user.id)
          .map((lawyer) => lawyer.userId);

        events = await prisma.calendarEvent.findMany({
          where: {
            OR: [
              // Include all of the current user's events
              { userId: session.user.id },
              // Include team events that are visible to team
              {
                lawyerId: { in: lawFirmLawyerIds },
                userId: { in: teamUserIds },
                visibleToTeam: true,
              },
            ],
          },
          include: {
            user: {
              select: {
                name: true,
              },
            },
          },
        });
      }
    } else if (view === "organization") {
      // Organization view - show events for a specific law firm
      if (lawFirmId) {
        // Find all lawyers in the specified law firm
        const lawFirmLawyers = await prisma.lawyer.findMany({
          where: {
            lawFirmId: lawFirmId,
          },
          select: {
            lawyerId: true,
            userId: true,
          },
        });

        // Get array of all lawyer IDs in the firm
        const lawFirmLawyerIds = lawFirmLawyers.map(
          (lawyer) => lawyer.lawyerId
        );

        // Get array of all userIds in the firm
        const firmUserIds = lawFirmLawyers.map((lawyer) => lawyer.userId);

        events = await prisma.calendarEvent.findMany({
          where: {
            OR: [
              // Include user's own events if they belong to this law firm
              {
                userId: session.user.id,
                lawyerId: { in: lawFirmLawyerIds },
              },
              // Include team events that are visible to team
              {
                lawyerId: { in: lawFirmLawyerIds },
                userId: { in: firmUserIds },
                visibleToTeam: true,
              },
            ],
          },
          include: {
            user: {
              select: {
                name: true,
              },
            },
          },
        });
      } else {
        // If no lawFirmId provided, just return user's events for backward compatibility
        events = await prisma.calendarEvent.findMany({
          where: {
            userId: session.user.id,
          },
        });
      }
    }

    // Convert dates to timestamps before returning
    const eventsWithTimestamps = events.map((event) => ({
      ...event,
      start: event.start.getTime(), // Convert Date to timestamp
      end: event.end.getTime(), // Convert Date to timestamp
    }));

    return NextResponse.json({ events: eventsWithTimestamps });
  } catch (error) {
    console.error("Error fetching events:", error);
    return NextResponse.json(
      { message: "Error fetching events" },
      { status: 500 }
    );
  }
}

// POST new event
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

    const body = await req.json();
    const validatedData = eventSchema.parse(body);

    // Get the user's lawFirmId
    const lawyer = await prisma.lawyer.findUnique({
      where: {
        userId: session.user.id,
      },
      select: {
        lawyerId: true,
      },
    });

    if (!lawyer) {
      return NextResponse.json(
        { message: "Lawyer profile not found for this user" },
        { status: 400 }
      );
    }

    const event = await prisma.calendarEvent.create({
      data: {
        title: validatedData.title,
        description: validatedData.description || "",
        start: new Date(validatedData.start),
        end: new Date(validatedData.end),
        color: validatedData.color,
        eventType: validatedData.eventType,
        visibleToTeam: validatedData.visibleToTeam,
        userId: session.user.id,
        lawyerId: lawyer.lawyerId,
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("Error creating event:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Error creating event" },
      { status: 500 }
    );
  }
}
