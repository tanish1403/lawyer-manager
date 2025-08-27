import { NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client from "@/lib/s3-client";
import { processDocument } from "@/lib/services/document-processor.service";

// Schema for document upload request
const documentUploadSchema = z.object({
  caseId: z.number(),
  documentType: z.string(),
  documentDesc: z.string().optional(),
  documentSize: z.number().optional(),
  documentExtension: z.string().optional(),
  isCorrespondence: z.boolean().optional(),
});

// Function to upload file to S3
const uploadToS3 = async (file: File, userId: string): Promise<string> => {
  try {
    console.log(`Starting S3 upload for user: ${userId}, file: ${file.name}`);
    // Generate a unique file name to prevent collisions
    const timestamp = Date.now();
    // Use file extension in the fileName directly
    const fileName = `${userId}/${timestamp}-${file.name.replace(
      /[^a-zA-Z0-9.-]/g,
      "_"
    )}`;
    console.log(`Generated S3 file name: ${fileName}`);

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log(`File converted to buffer, size: ${buffer.length} bytes`);

    // Prepare S3 upload command
    const bucketName = process.env.S3_BUCKET_NAME;
    console.log(`Using S3 bucket: ${bucketName}`);
    const putObjectCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
    });

    // Upload the file to S3
    console.log(`Sending file to S3...`);
    await s3Client.send(putObjectCommand);
    console.log(`S3 upload successful`);

    // Return the URL of the uploaded file
    const fileUrl = `https://${bucketName}.s3.${process.env.S3_REGION}.amazonaws.com/${fileName}`;
    console.log(`Generated S3 URL: ${fileUrl}`);
    return fileUrl;
  } catch (error) {
    console.error("Error uploading to S3:", error);
    throw new Error("Failed to upload file to S3");
  }
};

export async function POST(req: Request) {
  console.log("POST /api/documents - Request received");
  try {
    console.log("Authenticating session...");
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      console.log("POST /api/documents - Unauthorized request");
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.log(`Session authenticated for user: ${session.user.id}`);

    // Parse the request as FormData to get the file
    console.log("Parsing form data...");
    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      console.log("POST /api/documents - No file provided");
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    console.log(
      `File received: ${file.name}, size: ${file.size}, type: ${file.type}`
    );

    // Parse other form fields
    const caseId = Number(formData.get("caseId"));
    const documentType = formData.get("documentType") as string;
    const documentDesc = formData.get("documentDesc") as string | undefined;
    const isCorrespondence = formData.get("isCorrespondence") === "true";
    const documentExtension = file.name.split(".").pop();
    console.log(
      `Form data: caseId=${caseId}, documentType=${documentType}, isCorrespondence=${isCorrespondence}, extension=${documentExtension}`
    );

    // Validate input
    try {
      console.log("Validating input data...");
      documentUploadSchema.parse({
        caseId,
        documentType,
        documentDesc,
        documentSize: file.size,
        documentExtension,
        isCorrespondence,
      });
      console.log("Input validation successful");
    } catch (error) {
      console.error("Validation error:", error);
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    try {
      // 1. Upload file to S3
      console.log("Starting file upload to S3...");
      const documentLink = await uploadToS3(file, session.user.id);
      console.log(`File uploaded successfully to: ${documentLink}`);

      // 2. Process document with AI document processor service
      console.log(`Processing document with AI: ${documentLink}`);
      const metadata = await processDocument(
        documentLink,
        documentType,
        documentExtension
      );
      console.log("Document processing complete, metadata:", metadata);

      // 3. Save document record in database
      console.log("Saving document record to database...");
      const document = await prisma.document.create({
        data: {
          documentType,
          documentDesc: documentDesc || file.name,
          documentLink,
          documentSize: file.size,
          documentExtension,
          caseId,
          documentMetadata: metadata as any,
          isCorrespondence,
        },
      });
      console.log(`Document saved to database with ID: ${document.documentId}`);

      return NextResponse.json(document);
    } catch (error) {
      console.error("Error uploading document:", error);
      return NextResponse.json(
        { error: "Failed to upload document" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("POST /api/documents - Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve documents for a case
export async function GET(req: Request) {
  console.log("GET /api/documents - Request received");
  try {
    console.log("Authenticating session...");
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      console.log("GET /api/documents - Unauthorized request");
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.log(`Session authenticated for user: ${session.user.id}`);

    const url = new URL(req.url);
    const caseId = url.searchParams.get("caseId");
    console.log(`Request parameters: caseId=${caseId}`);

    try {
      // Get user's organization ID through proper relationship chain
      console.log(`Finding lawyer profile for user: ${session.user.id}`);
      const lawyer = await prisma.lawyer.findUnique({
        where: { userId: session.user.id },
        select: { lawFirmId: true },
      });

      if (!lawyer) {
        console.log("Lawyer profile not found");
        return NextResponse.json(
          { error: "Lawyer profile not found" },
          { status: 404 }
        );
      }
      console.log(`Found lawyer with lawFirmId: ${lawyer.lawFirmId}`);

      console.log(`Finding law firm with ID: ${lawyer.lawFirmId}`);
      const lawFirm = await prisma.lawFirm.findUnique({
        where: { lawFirmId: lawyer.lawFirmId },
        select: { organizationId: true },
      });

      if (!lawFirm?.organizationId) {
        console.log(
          "Organization not found, falling back to law firm level search"
        );
        // If organizationId is not found, search at law firm level instead
        if (!caseId || caseId === "all") {
          console.log(
            `Fetching documents for all cases in law firm: ${lawyer.lawFirmId}`
          );
          // Get all cases in this law firm
          const cases = await prisma.case.findMany({
            where: {
              OR: [
                {
                  caseLawFirmRelations: {
                    some: {
                      lawFirmId: lawyer.lawFirmId,
                    },
                  },
                },
                {
                  caseLawyerRelations: {
                    some: {
                      lawyer: {
                        lawFirmId: lawyer.lawFirmId,
                      },
                    },
                  },
                },
              ],
            },
            select: { caseId: true },
          });

          // If no cases exist, return an empty array
          if (cases.length === 0) {
            console.log("No cases found, returning empty array");
            return NextResponse.json([]);
          }

          const caseIds = cases.map((c) => c.caseId);
          console.log(
            `Found ${caseIds.length} cases at law firm level: ${caseIds.join(
              ", "
            )}`
          );

          // Get documents for all these cases
          console.log(`Fetching documents for cases: ${caseIds.join(", ")}`);
          const documents = await prisma.document.findMany({
            where: {
              caseId: { in: caseIds },
            },
            orderBy: {
              createdAt: "desc",
            },
          });
          console.log(
            `Found ${documents.length} documents across all cases in law firm`
          );

          return NextResponse.json(documents);
        } else {
          // If caseId is provided, return documents for that specific case
          console.log(`Fetching documents for specific case: ${caseId}`);
          const documents = await prisma.document.findMany({
            where: {
              caseId: Number(caseId),
            },
            orderBy: {
              createdAt: "desc",
            },
          });
          console.log(`Found ${documents.length} documents for case ${caseId}`);

          return NextResponse.json(documents);
        }
      }
      console.log(
        `Found law firm with organizationId: ${lawFirm.organizationId}`
      );

      // If no caseId is provided or 'all' is specified, return documents from all cases in the organization
      if (!caseId || caseId === "all") {
        console.log("Fetching documents for all cases in organization");
        // Find all law firms in the organization
        console.log(
          `Finding all law firms in organization: ${lawFirm.organizationId}`
        );
        const lawFirmsInOrg = await prisma.lawFirm.findMany({
          where: { organizationId: lawFirm.organizationId },
          select: { lawFirmId: true },
        });

        const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);
        console.log(`Found ${lawFirmIds.length} law firms in organization`);

        // Get all cases in these law firms
        console.log(
          `Finding all cases for law firms: ${lawFirmIds.join(", ")}`
        );
        const cases = await prisma.case.findMany({
          where: {
            OR: [
              {
                caseLawFirmRelations: {
                  some: {
                    lawFirmId: { in: lawFirmIds },
                  },
                },
              },
              {
                caseLawyerRelations: {
                  some: {
                    lawyer: {
                      lawFirmId: { in: lawFirmIds },
                    },
                  },
                },
              },
            ],
          },
          select: { caseId: true },
        });

        // If no cases exist, return an empty array
        if (cases.length === 0) {
          console.log("No cases found, returning empty array");
          return NextResponse.json([]);
        }

        const caseIds = cases.map((c) => c.caseId);
        console.log(`Found ${caseIds.length} cases: ${caseIds.join(", ")}`);

        // Get documents for all these cases
        console.log(`Fetching documents for cases: ${caseIds.join(", ")}`);
        const documents = await prisma.document.findMany({
          where: {
            caseId: { in: caseIds },
          },
          orderBy: {
            createdAt: "desc",
          },
        });
        console.log(`Found ${documents.length} documents across all cases`);

        return NextResponse.json(documents);
      }

      // If caseId is provided, return documents for that specific case
      console.log(`Fetching documents for specific case: ${caseId}`);
      const documents = await prisma.document.findMany({
        where: {
          caseId: Number(caseId),
        },
        orderBy: {
          createdAt: "desc",
        },
      });
      console.log(`Found ${documents.length} documents for case ${caseId}`);

      return NextResponse.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      return NextResponse.json(
        { error: "Failed to fetch documents" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("GET /api/documents - Error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred" },
      { status: 500 }
    );
  }
}
