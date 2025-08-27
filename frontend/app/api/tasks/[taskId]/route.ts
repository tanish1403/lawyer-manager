import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { Prisma } from "@prisma/client";

// Validation schema for task update
const taskUpdateSchema = z.object({
  taskName: z.string().min(1, "Task name is required").optional(),
  taskDesc: z.string().optional(),
  taskDueDate: z.string().optional(),
  taskPriority: z.string().optional(),
  caseId: z.number().optional(),
  timelineItemId: z.number().optional(),
  taskAssignee: z.string().optional(),
  taskStatus: z.string().optional(),
  notes: z.string().optional(),
});

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const taskId = parseInt((await params).taskId);
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (isNaN(taskId)) {
      return NextResponse.json({ message: "Invalid task ID" }, { status: 400 });
    }

    const body = await req.json();
    const validatedData = taskUpdateSchema.parse(body);

    // Convert date string to Date object if provided
    const taskDueDate = validatedData.taskDueDate
      ? new Date(validatedData.taskDueDate)
      : undefined;

    // Check if this is a subtask being completed
    const currentTask = await prisma.task.findUnique({
      where: { taskId },
      include: {
        parentTask: true,
      },
    });

    // Update the task
    const updatedTask = await prisma.task.update({
      where: { taskId },
      data: {
        ...(validatedData.taskName && { taskName: validatedData.taskName }),
        ...(validatedData.taskDesc !== undefined && {
          taskDesc: validatedData.taskDesc,
        }),
        ...(taskDueDate && { taskDueDate }),
        ...(validatedData.taskPriority && {
          taskPriority: validatedData.taskPriority,
        }),
        ...(validatedData.caseId && { caseId: validatedData.caseId }),
        ...(validatedData.timelineItemId && {
          timelineItemId: validatedData.timelineItemId,
        }),
        ...(validatedData.taskAssignee !== undefined && {
          taskAssignee: validatedData.taskAssignee,
        }),
        ...(validatedData.taskStatus && {
          taskStatus: validatedData.taskStatus,
        }),
        ...(validatedData.notes !== undefined && {
          notes: validatedData.notes,
        }),
      },
    });

    // Enhanced subtask completion logic
    if (currentTask?.parentTaskId && validatedData.taskStatus === "completed") {
      // Find the next subtask in order
      const nextSubtask = await prisma.task.findFirst({
        where: {
          parentTaskId: currentTask.parentTaskId,
          taskStatus: { not: "completed" },
          taskOrder: { gt: currentTask.taskOrder || 0 },
        },
        orderBy: {
          taskOrder: "asc",
        },
      });

      if (nextSubtask) {
        // Set the next subtask to in-progress
        await prisma.task.update({
          where: { taskId: nextSubtask.taskId },
          data: {
            taskStatus: "in-progress",
          },
        });

        // Update the parent task's assignee to the next subtask's assignee
        if (nextSubtask.taskAssignee) {
          await prisma.task.update({
            where: { taskId: currentTask.parentTaskId },
            data: {
              taskAssignee: nextSubtask.taskAssignee,
              // Ensure parent task reflects that work is continuing
              taskStatus: "in-progress",
            },
          });
        }
      } else {
        // Check if ALL subtasks are completed
        const remainingSubtasks = await prisma.task.findMany({
          where: {
            parentTaskId: currentTask.parentTaskId,
            taskStatus: { not: "completed" },
          },
        });

        if (remainingSubtasks.length === 0) {
          // All subtasks are completed, mark parent as completed
          // Keep the last subtask's assignee on the parent task
          await prisma.task.update({
            where: { taskId: currentTask.parentTaskId },
            data: {
              taskStatus: "completed",
              // Keep the current assignee (last subtask's assignee)
              taskAssignee: currentTask.taskAssignee,
            },
          });
        }
      }
    }

    return NextResponse.json({ task: updatedTask });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2025") {
        return NextResponse.json(
          { message: "Task not found" },
          { status: 404 }
        );
      }
      if (error.code === "P2003") {
        return NextResponse.json(
          {
            message:
              "Foreign key constraint failed. Invalid reference to related entity.",
          },
          { status: 400 }
        );
      }
    }

    console.error("Error updating task:", error);
    return NextResponse.json(
      { message: "Error updating task" },
      { status: 500 }
    );
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    const taskId = parseInt((await params).taskId);

    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    if (isNaN(taskId)) {
      return NextResponse.json({ message: "Invalid task ID" }, { status: 400 });
    }

    const task = await prisma.task.findUnique({
      where: {
        taskId,
      },
      include: {
        // Include parent task information if this is a subtask
        parentTask: {
          select: {
            taskId: true,
            taskName: true,
          },
        },
        // Include subtasks if this is a parent task
        subtasks: {
          include: {
            // This needs to be fixed - 'assignee' field doesn't exist
            // We fetch assignee information separately below
          },
          orderBy: {
            taskOrder: "asc", // Order by taskOrder
          },
        },
        // Include case information
        case: {
          select: {
            caseId: true,
            caseTitle: true,
          },
        },
        // Include timeline information
        timelineItem: {
          select: {
            timelineItemId: true,
            stageName: true,
          },
        },
        // Include creator information
        creator: {
          select: {
            name: true,
            image: true,
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ message: "Task not found" }, { status: 404 });
    }

    // Get assignee information separately (if available)
    let assignee = null;
    if (task.taskAssignee) {
      try {
        const lawyer = await prisma.lawyer.findFirst({
          where: {
            userId: task.taskAssignee,
          },
          include: {
            user: {
              select: {
                name: true,
                image: true,
              },
            },
            lawFirm: {
              select: {
                name: true,
                lawFirmId: true,
              },
            },
          },
        });

        if (lawyer) {
          assignee = {
            user: lawyer.user,
            lawFirm: lawyer.lawFirm,
          };
        }
      } catch (error) {
        console.error("Error fetching assignee:", error);
      }
    }

    return NextResponse.json({
      task: {
        ...task,
        assignee,
        subtasks: task.subtasks
          ? await Promise.all(
              task.subtasks.map(async (subtask) => {
                let subtaskAssignee = null;
                if (subtask.taskAssignee) {
                  try {
                    const lawyer = await prisma.lawyer.findFirst({
                      where: {
                        userId: subtask.taskAssignee,
                      },
                      include: {
                        user: {
                          select: {
                            name: true,
                            image: true,
                          },
                        },
                        lawFirm: {
                          select: {
                            name: true,
                            lawFirmId: true,
                          },
                        },
                      },
                    });

                    if (lawyer) {
                      subtaskAssignee = {
                        user: lawyer.user,
                        lawFirm: lawyer.lawFirm,
                      };
                    }
                  } catch (error) {
                    console.error(
                      `Error fetching assignee for subtask ${subtask.taskId}:`,
                      error
                    );
                  }
                }
                return {
                  ...subtask,
                  assignee: subtaskAssignee,
                };
              })
            )
          : [],
      },
    });
  } catch (error) {
    console.error("Error fetching task:", error);
    return NextResponse.json(
      { message: "Error fetching task" },
      { status: 500 }
    );
  }
}
