import { newEnforcer } from "casbin";
import { PrismaAdapter } from "casbin-prisma-adapter";
import path from "path";
import prisma from "@/lib/prisma";

let enforcer: any = null;

/**
 * Initialize the Casbin enforcer
 */
export async function initializeEnforcer() {
  if (enforcer) return enforcer;

  try {
    // Create a Prisma adapter
    const adapter = await PrismaAdapter.newAdapter(prisma);

    // Create enforcer
    enforcer = await newEnforcer(
      path.resolve(process.cwd(), "lib/casbin/model.conf"),
      adapter
    );

    return enforcer;
  } catch (error) {
    console.error("Failed to initialize Casbin enforcer:", error);
    throw error;
  }
}

/**
 * Check if the user has permission to perform the action on the resource
 * @param role - User role (e.g., orgAdmin, lawfirmAdmin, lawyer)
 * @param domain - The organization or lawfirm ID
 * @param resource - The resource being accessed (e.g., calendar, client, case)
 * @param action - The action being performed (e.g., read, create, update, delete)
 */
export async function checkPermission(
  role: string,
  domain: string,
  resource: string,
  action: string
): Promise<boolean> {
  const enforcer = await initializeEnforcer();
  return enforcer.enforce(role, domain, resource, action);
}

/**
 * Load policies from database
 * This function should be called to sync policies from your roles and permissions tables
 */
export async function loadPolicies() {
  try {
    const enforcer = await initializeEnforcer();

    // Clear existing policies
    await enforcer.clearPolicy();

    // Load roles and permissions from database
    const roles = await prisma.role.findMany({
      include: {
        rolePermissions: {
          include: {
            permission: true,
          },
        },
      },
    });

    // Add policies based on roles and permissions
    for (const role of roles) {
      for (const rolePermission of role.rolePermissions) {
        const permission = rolePermission.permission;

        // Add policy: role can perform action on resource in any domain
        await enforcer.addPolicy(
          role.name,
          "*", // Domain wildcard - this will be checked at runtime
          permission.resource,
          permission.action
        );
      }
    }

    // Add specific role hierarchies
    // For example: lawfirmAdmin can do everything a lawyer can do within their lawfirm
    await enforcer.addGroupingPolicy("lawfirmAdmin", "lawyer", "*");

    // orgAdmin is already handled in the matcher as a superuser

    return true;
  } catch (error) {
    console.error("Failed to load policies:", error);
    return false;
  }
}
