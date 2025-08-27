import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

export async function GET(req: Request) {
  console.log("GET /api/cases - Starting request");
  try {
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });
    console.log("GET /api/cases - Session:", session?.user?.id);

    if (!session) {
      console.log("GET /api/cases - Unauthorized request");
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const cases = await prisma.case.findMany({
      where: {
        OR: [
          {
            caseLawyerRelations: {
              some: {
                lawyer: {
                  userId: session.user.id,
                },
              },
            },
          },
          {
            caseCreatedById: session.user.id,
          },
        ],
      },
      include: {
        caseClientRelations: {
          include: {
            client: {
              select: {
                name: true,
              },
            },
          },
        },
        caseCreatedBy: {
          select: {
            name: true,
            email: true,
          },
        },
        caseLawyerRelations: {
          include: {
            lawyer: {
              select: {
                barNumber: true,
                licenseState: true,
                yearsOfExperience: true,
                user: {
                  select: {
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    console.log(`GET /api/cases - Found ${cases.length} cases`);

    return NextResponse.json({ cases });
  } catch (error) {
    console.error("Error fetching cases:", error);
    return NextResponse.json(
      {
        message: "Error fetching cases",
        error: error instanceof Error ? error.message : String(error),
        source: "GET /api/cases",
      },
      { status: 500 }
    );
  }
}

const createCaseSchema = z.object({
  caseTitle: z.string().min(1, "Case title is required"),
  caseType: z.string().min(1, "Case type is required"),
  casePriority: z.string().min(1, "Case priority is required"),
  lawFirmIds: z.array(z.number()).optional(),
  clients: z.array(
    z.object({
      name: z.string().min(1, "Client name is required"),
      email: z.string().email("Invalid client email address"),
    })
  ),
  timelineStages: z
    .array(
      z.object({
        stageName: z.string().min(1, "Stage name is required"),
        stageDescription: z.string().optional(),
        timelineItemNumber: z.number(),
        timelineItemStatus: z
          .string()
          .min(1, "Timeline item status is required"),
      })
    )
    .optional(),
});

export async function POST(req: Request) {
  console.log("POST /api/cases - Starting request");
  try {
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });
    console.log("POST /api/cases - Session:", session?.user?.id);

    if (!session) {
      console.log("POST /api/cases - Unauthorized request");
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    let body;
    try {
      body = await req.json();
      console.log("POST /api/cases - Request body:", body);
    } catch (error: any) {
      console.log("POST /api/cases - Invalid JSON payload:", error.message);
      return NextResponse.json(
        {
          message: "Invalid JSON payload",
          error: error.message,
          source: "POST /api/cases - JSON parsing",
        },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object") {
      console.log("POST /api/cases - Invalid request body type");
      return NextResponse.json(
        {
          message: "Invalid request body",
          error: "Request body must be a non-null object",
          source: "POST /api/cases - body validation",
        },
        { status: 400 }
      );
    }

    try {
      const validatedData = createCaseSchema.parse(body);
      console.log("POST /api/cases - Validated data:", validatedData);

      // Begin transaction to create case and relationships
      const result = await prisma.$transaction(async (tx) => {
        // Create the case
        const newCase = await tx.case.create({
          data: {
            caseTitle: validatedData.caseTitle,
            caseType: validatedData.caseType,
            casePriority: validatedData.casePriority,
            caseCreatedById: session.user.id,
          },
        });
        console.log("POST /api/cases - Created new case:", newCase.caseId);

        // If no law firms specified, try to get creator's law firm
        let lawFirmIdsToConnect = validatedData.lawFirmIds || [];

        if (lawFirmIdsToConnect.length === 0) {
          // Try to get the user's law firm
          const lawyer = await tx.lawyer.findUnique({
            where: { userId: session.user.id },
            select: { lawFirmId: true },
          });
          console.log(
            "POST /api/cases - Found lawyer's law firm:",
            lawyer?.lawFirmId
          );

          if (lawyer?.lawFirmId) {
            lawFirmIdsToConnect = [lawyer.lawFirmId];
          }
        }

        // Create law firm relations
        for (const lawFirmId of lawFirmIdsToConnect) {
          await tx.caseLawFirmRelation.create({
            data: {
              caseId: newCase.caseId,
              lawFirmId,
            },
          });
          console.log(
            `POST /api/cases - Created law firm relation for firm ${lawFirmId}`
          );
        }

        // Create client relations
        if (validatedData.clients.length > 0) {
          console.log(
            `POST /api/cases - Processing ${validatedData.clients.length} clients`
          );
          const clientPromises = validatedData.clients.map(
            async (clientData) => {
              // Check if client exists
              let client = await tx.client.findFirst({
                where: {
                  email: clientData.email,
                },
              });
              console.log(
                `POST /api/cases - Client ${clientData.email} exists:`,
                !!client
              );

              // Create client if doesn't exist
              if (!client) {
                client = await tx.client.create({
                  data: {
                    name: clientData.name,
                    email: clientData.email,
                  },
                });
                console.log(
                  `POST /api/cases - Created new client:`,
                  client.clientId
                );
              }

              // Create relation
              return tx.caseClientRelation.create({
                data: {
                  caseId: newCase.caseId,
                  clientId: client.clientId,
                },
              });
            }
          );

          await Promise.all(clientPromises);
          console.log("POST /api/cases - Created all client relations");
        }

        // Create timeline and timeline items if provided
        if (
          validatedData.timelineStages &&
          validatedData.timelineStages.length > 0
        ) {
          console.log(
            `POST /api/cases - Processing ${validatedData.timelineStages.length} timeline stages`
          );
          // First create the timeline
          const timeline = await tx.timeline.create({
            data: {
              caseId: newCase.caseId,
            },
          });
          console.log(
            "POST /api/cases - Created timeline:",
            timeline.timelineId
          );

          // Then create all timeline items
          const timelineItemPromises = validatedData.timelineStages.map(
            (stage) => {
              return tx.timelineItem.create({
                data: {
                  timelineId: timeline.timelineId,
                  stageName: stage.stageName,
                  stageDescription: stage.stageDescription || null,
                  timelineItemNumber: stage.timelineItemNumber,
                  timelineItemStatus: stage.timelineItemStatus,
                },
              });
            }
          );

          await Promise.all(timelineItemPromises);
          console.log("POST /api/cases - Created all timeline items");
        }

        return newCase;
      });

      console.log("POST /api/cases - Transaction completed successfully");
      return NextResponse.json({ case: result });
    } catch (validationError) {
      if (validationError instanceof z.ZodError) {
        console.log(
          "POST /api/cases - Validation error:",
          validationError.errors
        );
        return NextResponse.json(
          {
            message: "Validation error",
            errors: validationError.errors,
            source: "POST /api/cases - validation",
          },
          { status: 400 }
        );
      }
      throw validationError; // Re-throw if it's not a validation error
    }
  } catch (error) {
    console.error("Error creating case:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorCode =
      error instanceof Error && "code" in error
        ? (error as any).code
        : undefined;

    return NextResponse.json(
      {
        message: "Error creating case",
        error: errorMessage,
        code: errorCode,
        type: error instanceof Error ? error.constructor.name : typeof error,
        source: "POST /api/cases",
      },
      { status: 500 }
    );
  }
}
