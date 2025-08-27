import prisma from "@/lib/prisma";

// Default storage tier settings
export const DEFAULT_STORAGE_TIERS = [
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

export interface StorageTierData {
  id?: string;
  name: string;
  description?: string | null;
  limitGB: number;
}

/**
 * Initialize default storage tiers in the database
 */
export async function initializeStorageTiers(): Promise<void> {
  try {
    for (const tier of DEFAULT_STORAGE_TIERS) {
      await prisma.storageTier.upsert({
        where: { name: tier.name },
        update: {}, // Don't update if exists
        create: tier,
      });
    }
  } catch (error) {
    console.error("Error initializing storage tiers:", error);
    throw error;
  }
}

/**
 * Get all storage tiers
 */
export async function getAllStorageTiers(): Promise<StorageTierData[]> {
  try {
    await initializeStorageTiers();
    return await prisma.storageTier.findMany({
      orderBy: { limitGB: "asc" },
    });
  } catch (error) {
    console.error("Error fetching storage tiers:", error);
    throw error;
  }
}

/**
 * Get a storage tier by name
 * @param tierName - The name of the tier to fetch
 * @returns The storage tier information or null if not found
 */
export async function getStorageTierByName(
  tierName: string
): Promise<StorageTierData | null> {
  try {
    await initializeStorageTiers();
    return await prisma.storageTier.findUnique({
      where: { name: tierName },
    });
  } catch (error) {
    console.error(`Error fetching storage tier ${tierName}:`, error);
    throw error;
  }
}

/**
 * Get storage limit for a user
 * @param userId - The user ID
 * @returns The storage limit in GB
 */
export async function getStorageLimitForUser(userId: string): Promise<number> {
  try {
    // Get user info to check storage tier
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Initialize the storage tiers
    await initializeStorageTiers();

    // Get storage limit from StorageTier model
    const storageTier = await prisma.storageTier.findUnique({
      where: { name: user.storageTier || "FREE" },
    });

    // Default to FREE tier (5GB) if tier not found
    return storageTier?.limitGB || 5;
  } catch (error) {
    console.error("Error getting storage limit for user:", error);
    return 5; // Default to 5GB on error
  }
}

/**
 * Calculate storage usage for an organization
 * @param organizationId - The organization ID
 * @returns The storage usage in GB
 */
export async function calculateOrganizationStorageUsage(
  organizationId: string
): Promise<number> {
  try {
    // Find all law firms in this organization
    const lawFirmsInOrg = await prisma.lawFirm.findMany({
      where: { organizationId },
      select: { lawFirmId: true },
    });

    const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);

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

    return parseFloat((storageUsedBytes / (1024 * 1024 * 1024)).toFixed(2));
  } catch (error) {
    console.error("Error calculating organization storage usage:", error);
    return 0;
  }
}
