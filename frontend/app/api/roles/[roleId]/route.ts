import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ roleId: string }> }
) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Check if user has permission to delete roles (implement your authorization logic)
    // ...

    const roleId = (await params).roleId;

    // Delete role-permission relationships first (these would be automatically deleted
    // with ON DELETE CASCADE, but we're being explicit here)
    await prisma.rolePermission.deleteMany({
      where: { roleId },
    });

    // Now delete the role
    await prisma.role.delete({
      where: { id: roleId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting role:", error);
    return NextResponse.json(
      { message: "Error deleting role" },
      { status: 500 }
    );
  }
}
