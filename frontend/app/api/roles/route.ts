import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const createRoleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  permissions: z.record(z.array(z.string())),
});

// Create a new role
export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Check if user has permission to create roles (implement your authorization logic)
    // ...

    const body = await req.json();
    const data = createRoleSchema.parse(body);

    // Create the role in database
    const role = await prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
      },
    });

    // Create permissions and role-permission relationships
    for (const [resource, actions] of Object.entries(data.permissions)) {
      for (const action of actions) {
        // Find or create permission
        let permission = await prisma.permission.findFirst({
          where: { resource, action },
        });

        if (!permission) {
          permission = await prisma.permission.create({
            data: { resource, action },
          });
        }

        // Create role-permission relationship
        await prisma.rolePermission.create({
          data: {
            roleId: role.id,
            permissionId: permission.id,
          },
        });
      }
    }

    return NextResponse.json(role);
  } catch (error) {
    console.error("Error creating role:", error);
    return NextResponse.json(
      { message: "Error creating role" },
      { status: 500 }
    );
  }
}

// Get all roles
export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const roles = await prisma.role.findMany({
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    // Transform data for easier consumption by front-end
    const formattedRoles = roles.map((role) => {
      const permissions: Record<string, string[]> = {};

      role.rolePermissions.forEach((rp) => {
        const resource = rp.permission.resource;
        const action = rp.permission.action;

        if (!permissions[resource]) {
          permissions[resource] = [];
        }

        permissions[resource].push(action);
      });

      return {
        id: role.id,
        name: role.name,
        description: role.description,
        permissions,
      };
    });

    return NextResponse.json(formattedRoles);
  } catch (error) {
    console.error("Error fetching roles:", error);
    return NextResponse.json(
      { message: "Error fetching roles" },
      { status: 500 }
    );
  }
}
