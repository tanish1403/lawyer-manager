import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

// Schema for calendar settings validation
const calendarSettingsSchema = z.object({
  weekdayAvailability: z.object({
    monday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    tuesday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    wednesday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    thursday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    friday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    saturday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
    sunday: z.object({
      enabled: z.boolean(),
      startTime: z.string(),
      endTime: z.string(),
    }),
  }),
  bufferTime: z.number().min(0).max(60),
  minimumNotice: z.number().min(0),
  meetingDurations: z.array(z.number()),
  defaultDuration: z.number(),
  shareEnabled: z.boolean(),
  meetingName: z.string().min(1),
  meetingDescription: z.string().optional(),
});

// GET calendar settings for the current user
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

    // Get or create calendar settings for the user
    let settings = await prisma.calendarSettings.findUnique({
      where: {
        userId: session.user.id,
      },
    });

    if (!settings) {
      // Create default calendar settings for the user
      const defaultWeekdayAvailability = {
        monday: { enabled: true, startTime: "09:00", endTime: "17:00" },
        tuesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
        wednesday: { enabled: true, startTime: "09:00", endTime: "17:00" },
        thursday: { enabled: true, startTime: "09:00", endTime: "17:00" },
        friday: { enabled: true, startTime: "09:00", endTime: "17:00" },
        saturday: { enabled: false, startTime: "09:00", endTime: "17:00" },
        sunday: { enabled: false, startTime: "09:00", endTime: "17:00" },
      };

      settings = await prisma.calendarSettings.create({
        data: {
          userId: session.user.id,
          weekdayAvailability: defaultWeekdayAvailability,
          shareEnabled: false,
          meetingName: `Meeting with ${session.user.name || "me"}`,
        },
      });
    }

    // Get the frontend URL for the booking link
    const baseUrl =
      process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
    const bookingUrl = `${baseUrl}/book/${settings.bookingLinkId}`;

    return NextResponse.json({
      settings: {
        ...settings,
        bookingUrl,
      },
    });
  } catch (error) {
    console.error("Error fetching calendar settings:", error);
    return NextResponse.json(
      { message: "Error fetching calendar settings" },
      { status: 500 }
    );
  }
}

// PUT update calendar settings
export async function PUT(req: Request) {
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
    const validatedSettings = calendarSettingsSchema.parse(body);

    // Update or create settings
    const settings = await prisma.calendarSettings.upsert({
      where: {
        userId: session.user.id,
      },
      update: {
        weekdayAvailability: validatedSettings.weekdayAvailability,
        bufferTime: validatedSettings.bufferTime,
        minimumNotice: validatedSettings.minimumNotice,
        meetingDurations: validatedSettings.meetingDurations,
        defaultDuration: validatedSettings.defaultDuration,
        shareEnabled: validatedSettings.shareEnabled,
        meetingName: validatedSettings.meetingName,
        meetingDescription: validatedSettings.meetingDescription,
      },
      create: {
        userId: session.user.id,
        weekdayAvailability: validatedSettings.weekdayAvailability,
        bufferTime: validatedSettings.bufferTime,
        minimumNotice: validatedSettings.minimumNotice,
        meetingDurations: validatedSettings.meetingDurations,
        defaultDuration: validatedSettings.defaultDuration,
        shareEnabled: validatedSettings.shareEnabled,
        meetingName: validatedSettings.meetingName,
        meetingDescription: validatedSettings.meetingDescription,
      },
    });

    // Return the updated settings with the booking URL
    const baseUrl =
      process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";
    const bookingUrl = `${baseUrl}/book/${settings.bookingLinkId}`;

    return NextResponse.json({
      settings: {
        ...settings,
        bookingUrl,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Invalid data", errors: error.errors },
        { status: 400 }
      );
    }

    console.error("Error updating calendar settings:", error);
    return NextResponse.json(
      { message: "Error updating calendar settings" },
      { status: 500 }
    );
  }
}
