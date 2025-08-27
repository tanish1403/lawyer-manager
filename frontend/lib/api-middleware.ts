import { NextRequest, NextResponse } from "next/server";
import { checkPermission } from "./casbin/enforcer";
import prisma from "@/lib/prisma";

/**
 * Middleware to check if the user has permission to access the API endpoint
 * @param req - The request object
 * @param resource - The resource being accessed (e.g., 'calendar', 'client', 'case')
 * @param action - The action being performed (e.g., 'read', 'create', 'update', 'delete')
 */
export async function withPermission(
  req: NextRequest,
  resource: string,
  action: string
) {
  try {
    // Get session cookie
    const sessionCookie = req.cookies.get("sessionid");
    if (!sessionCookie) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log(sessionCookie);

    // Get session from database
    const session = await prisma.session.findUnique({
      where: { id: sessionCookie.value },
      include: { user: true },
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user role from session
    const userRole = session.user.designation || "user";

    // Get organization or lawfirm ID from session or request
    // This will need to be customized based on your data model
    let domain = "*";

    if (userRole === "lawyer") {
      // Fetch lawyer's lawfirm
      const lawyer = await prisma.lawyer.findFirst({
        where: { userId: session.user.id },
        select: { lawFirmId: true },
      });
      if (lawyer) {
        domain = lawyer.lawFirmId.toString();
      }
    } else if (userRole === "lawfirmAdmin") {
      // Similarly fetch lawfirm
      const lawyer = await prisma.lawyer.findFirst({
        where: { userId: session.user.id },
        select: { lawFirmId: true },
      });
      if (lawyer) {
        domain = lawyer.lawFirmId.toString();
      }
    } else if (userRole === "orgAdmin") {
      // Fetch organization
      const organization = await prisma.organization.findFirst({
        where: {
          // Use the appropriate field to link organization to user
          // This is an example, adjust according to your schema
          id: session.user.id,
        },
        select: { id: true },
      });
      if (organization) {
        domain = organization.id;
      }
    }

    // Check permission using Casbin
    const hasPermission = await checkPermission(
      userRole,
      domain,
      resource,
      action
    );

    if (!hasPermission) {
      return NextResponse.json(
        { error: "Forbidden: Insufficient permissions" },
        { status: 403 }
      );
    }

    // Permission granted, proceed with the request
    return null;
  } catch (error) {
    console.error("Error checking permission:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * Example usage in an API route:
 *
 * export async function GET(req: NextRequest) {
 *   // Check permission for 'calendar' resource and 'read' action
 *   const permissionCheck = await withPermission(req, 'calendar', 'read');
 *
 *   // If permissionCheck is not null, it means there was an error or permission denied
 *   if (permissionCheck) return permissionCheck;
 *
 *   // Continue with the API logic...
 *   return NextResponse.json({ data: 'Calendar data' });
 * }
 */
