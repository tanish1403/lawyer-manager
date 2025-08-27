import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

/**
 * GET /api/me/permissions
 * Fetches the current user's permissions based on their role
 */
export async function GET(req: Request) {
  try {
    // Get session cookie
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user role (designation in your schema)
    const userRole = session.user.designation || "user";

    // Fetch the role and its permissions from database
    const userRoleData = await prisma.role.findUnique({
      where: { name: userRole },
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    if (!userRoleData) {
      return NextResponse.json({
        role: userRole,
        permissions: {},
      });
    }

    // Format permissions as a Record<string, string[]>
    const formattedPermissions: Record<string, string[]> = {};

    userRoleData.rolePermissions.forEach((rp) => {
      const resource = rp.permission.resource;
      const action = rp.permission.action;

      if (!formattedPermissions[resource]) {
        formattedPermissions[resource] = [];
      }

      formattedPermissions[resource].push(action);
    });

    // Return user role and permissions
    return NextResponse.json({
      role: userRole,
      permissions: formattedPermissions,
    });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
