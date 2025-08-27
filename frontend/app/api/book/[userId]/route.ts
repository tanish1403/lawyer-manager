import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import { startOfDay, endOfDay, parseISO, addHours, format } from "date-fns";

// Schema for booking request validation
const bookingSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  date: z.string().refine((date) => !isNaN(new Date(date).getTime()), {
    message: "Invalid date format",
  }),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Time must be in HH:MM format"),
  duration: z.number().min(15, "Duration must be at least 15 minutes"),
  notes: z.string().optional(),
});

// GET available slots for a specific day
export async function GET(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    if (!date) {
      return NextResponse.json(
        { message: "Date parameter is required" },
        { status: 400 }
      );
    }

    // Find calendar settings by booking link ID
    const settings = await prisma.calendarSettings.findUnique({
      where: {
        bookingLinkId: userId,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            designation: true,
          },
        },
      },
    });

    if (!settings || !settings.shareEnabled) {
      return NextResponse.json(
        { message: "Booking link not found or not enabled" },
        { status: 404 }
      );
    }

    // Check if the requested date is available based on weekday availability
    const dateObj = new Date(date);
    const dayOfWeek = [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ][dateObj.getDay()];
    const availability = (settings.weekdayAvailability as any)[dayOfWeek];

    console.log("Availability:", availability);

    if (!availability || !availability.enabled) {
      return NextResponse.json({ slots: [] });
    }

    // Get the start and end times for the day from availability settings
    const startTime = availability.startTime.split(":");
    const endTime = availability.endTime.split(":");

    const startDateTime = new Date(dateObj);
    startDateTime.setHours(
      parseInt(startTime[0]),
      parseInt(startTime[1]),
      0,
      0
    );

    const endDateTime = new Date(dateObj);
    endDateTime.setHours(parseInt(endTime[0]), parseInt(endTime[1]), 0, 0);

    // Get all blocking events for this user on this day
    const events = await prisma.calendarEvent.findMany({
      where: {
        userId: settings.userId,
        blocking: true,
        start: {
          gte: startOfDay(dateObj),
        },
        end: {
          lte: endOfDay(dateObj),
        },
      },
    });

    // Generate available time slots (30-minute increments)
    const slots = [];
    const slotDuration = 30; // minutes
    const bufferTime = settings.bufferTime || 0;
    const minimumNoticeHours = settings.minimumNotice || 0;
    const now = new Date();
    const minimumStart = addHours(now, minimumNoticeHours);

    let currentSlotStart = new Date(startDateTime);
    while (currentSlotStart < endDateTime) {
      const currentSlotEnd = new Date(currentSlotStart);
      currentSlotEnd.setMinutes(currentSlotEnd.getMinutes() + slotDuration);

      // Skip if slot starts in the past or within the minimum notice period
      if (currentSlotStart < minimumStart) {
        currentSlotStart = new Date(currentSlotEnd);
        continue;
      }

      // Check if slot overlaps with any blocking event
      const isBlocked = events.some((event) => {
        const eventStart = new Date(event.start);
        const eventEnd = new Date(event.end);

        // Add buffer time before and after the event
        const eventStartWithBuffer = new Date(eventStart);
        eventStartWithBuffer.setMinutes(
          eventStartWithBuffer.getMinutes() - bufferTime
        );

        const eventEndWithBuffer = new Date(eventEnd);
        eventEndWithBuffer.setMinutes(
          eventEndWithBuffer.getMinutes() + bufferTime
        );

        return (
          (currentSlotStart >= eventStartWithBuffer &&
            currentSlotStart < eventEndWithBuffer) ||
          (currentSlotEnd > eventStartWithBuffer &&
            currentSlotEnd <= eventEndWithBuffer) ||
          (currentSlotStart <= eventStartWithBuffer &&
            currentSlotEnd >= eventEndWithBuffer)
        );
      });

      if (!isBlocked) {
        slots.push({
          start: format(currentSlotStart, "yyyy-MM-dd'T'HH:mm:ss"),
          end: format(currentSlotEnd, "yyyy-MM-dd'T'HH:mm:ss"),
        });
      }

      // Move to next slot
      currentSlotStart = new Date(currentSlotEnd);
    }

    console.log("Booking information:", {
      user: settings.user,
      settings: {
        meetingName: settings.meetingName,
        meetingDescription: settings.meetingDescription,
        availableDurations: settings.meetingDurations as number[],
        defaultDuration: settings.defaultDuration,
      },
      slots,
    });

    return NextResponse.json({
      user: settings.user,
      settings: {
        meetingName: settings.meetingName,
        meetingDescription: settings.meetingDescription,
        availableDurations: settings.meetingDurations as number[],
        defaultDuration: settings.defaultDuration,
      },
      slots,
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json(
      { message: "Error fetching booking information" },
      { status: 500 }
    );
  }
}

// POST create a booking
export async function POST(
  req: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    // Find calendar settings by booking link ID
    const settings = await prisma.calendarSettings.findUnique({
      where: {
        bookingLinkId: userId,
      },
    });

    if (!settings || !settings.shareEnabled) {
      return NextResponse.json(
        { message: "Booking link not found or not enabled" },
        { status: 404 }
      );
    }

    // Validate booking request
    const body = await req.json();
    const booking = bookingSchema.parse(body);

    // Combine date and time to create start and end timestamps
    const dateTime = `${booking.date}T${booking.time}:00`;
    const startTime = parseISO(dateTime);
    const endTime = addHours(startTime, booking.duration / 60);

    // Check if the slot is still available
    const existingEvents = await prisma.calendarEvent.findMany({
      where: {
        userId: settings.userId,
        blocking: true,
        OR: [
          {
            start: {
              lte: startTime,
            },
            end: {
              gt: startTime,
            },
          },
          {
            start: {
              lt: endTime,
            },
            end: {
              gte: endTime,
            },
          },
          {
            start: {
              gte: startTime,
            },
            end: {
              lte: endTime,
            },
          },
        ],
      },
    });

    if (existingEvents.length > 0) {
      return NextResponse.json(
        { message: "The selected time slot is no longer available" },
        { status: 409 }
      );
    }

    // Find the user's lawyer profile
    const lawyer = await prisma.lawyer.findFirst({
      where: {
        userId: settings.userId,
      },
    });

    if (!lawyer) {
      return NextResponse.json(
        { message: "Could not find user lawyer profile" },
        { status: 500 }
      );
    }

    // Create a new calendar event for the booking
    const event = await prisma.calendarEvent.create({
      data: {
        title: `${settings.meetingName} with ${booking.name}`,
        description: booking.notes || "",
        start: startTime,
        end: endTime,
        color: "#4f46e5", // Indigo color for booked meetings
        eventType: "meeting",
        visibleToTeam: true,
        blocking: true,
        userId: settings.userId,
        lawyerId: lawyer.lawyerId,
        externalUserName: booking.name,
        externalUserEmail: booking.email,
        bookingNotes: booking.notes,
      },
    });

    return NextResponse.json({
      message: "Booking successful",
      event: {
        id: event.id,
        title: event.title,
        start: event.start,
        end: event.end,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Invalid booking data", errors: error.errors },
        { status: 400 }
      );
    }

    console.error("Error creating booking:", error);
    return NextResponse.json(
      { message: "Error creating booking" },
      { status: 500 }
    );
  }
}
