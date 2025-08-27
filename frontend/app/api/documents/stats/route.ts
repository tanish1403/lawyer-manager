import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getStorageLimitForUser } from "@/lib/services/storage-tier.service";

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session?.user?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // First, get the lawyer record to access the law firm
    const lawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      select: { lawFirmId: true },
    });

    if (!lawyer) {
      return NextResponse.json(
        { error: "Lawyer profile not found" },
        { status: 404 }
      );
    }

    // Get the law firm to access the organization
    const lawFirm = await prisma.lawFirm.findUnique({
      where: { lawFirmId: lawyer.lawFirmId },
      select: { organizationId: true, lawFirmId: true },
    });

    if (!lawFirm) {
      return NextResponse.json(
        { error: "Law firm not found" },
        { status: 404 }
      );
    }

    // Find cases based on either organization or just the law firm
    let lawFirmIds: number[] = [];
    if (lawFirm.organizationId) {
      // If organization exists, find all law firms in this organization
      const lawFirmsInOrg = await prisma.lawFirm.findMany({
        where: { organizationId: lawFirm.organizationId },
        select: { lawFirmId: true },
      });
      lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);
    } else {
      // If no organization, just use the current law firm
      lawFirmIds = [lawFirm.lawFirmId];
    }

    // Get all cases associated with these law firms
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
      select: {
        caseId: true,
      },
    });

    const caseIds = cases.map((c) => c.caseId);

    // Return default values if no cases exist
    if (cases.length === 0) {
      // Get user info to check storage tier
      const user = await prisma.user.findUnique({
        where: {
          id: session.user.id,
        },
      });

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      // Get storage limit from service
      const totalStorageGB = await getStorageLimitForUser(session.user.id);

      return NextResponse.json({
        totalDocuments: 0,
        storageUsed: 0,
        totalStorage: totalStorageGB,
        signatures: {
          total: 0,
          signed: 0,
          pending: 0,
        },
        documentTypes: {
          pdf: 0,
          word: 0,
          images: 0,
          others: 0,
        },
        caseCount: 0,
        tierName: user.storageTier || "FREE",
      });
    }

    // Count all documents
    const totalDocuments = await prisma.document.count({
      where: {
        caseId: {
          in: caseIds,
        },
      },
    });

    // Calculate storage used
    const documents = await prisma.document.findMany({
      where: {
        caseId: {
          in: caseIds,
        },
      },
      select: {
        documentSize: true,
      },
    });

    // Sum up document sizes (convert bytes to GB)
    const storageUsedBytes = documents.reduce(
      (acc: number, doc: { documentSize: number | null }) =>
        acc + (doc.documentSize || 0),
      0
    );
    const storageUsedGB = parseFloat(
      (storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2)
    );

    // Get user info to check storage tier
    const user = await prisma.user.findUnique({
      where: {
        id: session.user.id,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get storage limit from service
    const totalStorageGB = await getStorageLimitForUser(session.user.id);

    // Count document extensions to determine types
    const documentExtensions = await prisma.document.groupBy({
      by: ["documentExtension"],
      where: {
        caseId: {
          in: caseIds,
        },
      },
      _count: true,
    });

    // Group extensions by type
    const pdf =
      documentExtensions.find((ext) => ext.documentExtension === "pdf")
        ?._count || 0;

    const word = documentExtensions
      .filter((ext) => ["doc", "docx"].includes(ext.documentExtension || ""))
      .reduce((acc: number, curr: any) => acc + curr._count, 0);

    const images = documentExtensions
      .filter((ext) =>
        ["jpg", "jpeg", "png", "gif"].includes(ext.documentExtension || "")
      )
      .reduce((acc: number, curr: any) => acc + curr._count, 0);

    const others = totalDocuments - pdf - word - images;

    // Count documents by signed status
    const signedDocuments = await prisma.document.count({
      where: {
        caseId: {
          in: caseIds,
        },
        documentIsSigned: true,
      },
    });

    const pendingSignatures = await prisma.document.count({
      where: {
        caseId: {
          in: caseIds,
        },
        documentIsSigned: false,
      },
    });

    return NextResponse.json({
      totalDocuments,
      storageUsed: storageUsedGB,
      totalStorage: totalStorageGB,
      signatures: {
        total: signedDocuments + pendingSignatures,
        signed: signedDocuments,
        pending: pendingSignatures,
      },
      documentTypes: {
        pdf,
        word,
        images,
        others,
      },
      caseCount: caseIds.length,
      tierName: user.storageTier || "FREE",
    });
  } catch (error) {
    console.error("Error fetching document stats:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
