import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3Client from "@/lib/s3-client";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ documentId: string }> }
) {
  try {
    // Authenticate user
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const documentId = parseInt((await params).documentId);
    if (isNaN(documentId)) {
      return NextResponse.json(
        { error: "Invalid document ID" },
        { status: 400 }
      );
    }

    // Fetch document from database
    const document = await prisma.document.findUnique({
      where: { documentId },
    });

    if (!document) {
      return NextResponse.json(
        { error: "Document not found" },
        { status: 404 }
      );
    }

    // Generate pre-signed URL for file access
    const documentUrl = document.documentLink;
    // Extract the key from the full S3 URL
    const urlParts = new URL(documentUrl);
    const bucketName = process.env.S3_BUCKET_NAME || "";
    const key = urlParts.pathname.substring(1); // Remove leading slash

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });

    // Create a presigned URL that expires in 15 minutes
    const presignedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 900,
    });

    return NextResponse.json({ url: presignedUrl });
  } catch (error) {
    console.error("Error generating document preview URL:", error);
    return NextResponse.json(
      { error: "Failed to generate preview URL" },
      { status: 500 }
    );
  }
}
