import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";
// import { sendEmail } from "@/lib/email"; // You'll need to implement this

const sendIntakeFormSchema = z.object({
  clientId: z.number(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ caseId: string }> }
) {
  try {
    const caseId = (await params).caseId;
    const session = await auth.api.getSession({
      query: {
        disableCookieCache: true,
      },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { clientId } = sendIntakeFormSchema.parse(body);

    const client = await prisma.client.findUnique({
      where: { clientId },
      include: {
        caseClientRelations: {
          where: { caseId: parseInt(caseId) },
        },
      },
    });

    if (!client || client.caseClientRelations.length === 0) {
      return NextResponse.json(
        { message: "Client not found or not associated with this case" },
        { status: 404 }
      );
    }

    // Generate a unique token for the intake form
    const token = crypto.randomUUID();

    // Update the case with the pending intake form token
    await prisma.case.update({
      where: { caseId: parseInt(caseId) },
      data: {
        caseIntakeFormData: {
          pendingToken: token,
          clientId: clientId,
          status: "pending",
          sentAt: new Date().toISOString(),
        },
      },
    });

    // Send email to client
    // await sendEmail({
    //   to: client.email,
    //   subject: "Immigration Case Intake Form",
    //   html: `
    //     <p>Please click the link below to fill out your immigration case intake form:</p>
    //     <a href="${process.env.NEXT_PUBLIC_APP_URL}/intake-form/${params.caseId}/${token}">
    //       Fill Out Intake Form
    //     </a>
    //   `,
    // });

    console.log(
      `${process.env.NEXT_PUBLIC_APP_URL}/intake-form/${caseId}/${token}`
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error sending intake form:", error);
    return NextResponse.json(
      { message: "Error sending intake form" },
      { status: 500 }
    );
  }
}
