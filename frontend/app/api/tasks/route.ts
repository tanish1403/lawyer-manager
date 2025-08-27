import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";
import { randomUUID } from "crypto";

// Validation schema for task creation
const taskSchema = z.object({
  taskName: z.string().min(1, "Task name is required"),
  taskDesc: z.string().optional(),
  taskDueDate: z.string().optional(),
  taskPriority: z.string().optional(),
  caseId: z.number().optional(),
  timelineItemId: z.number().optional(),
  taskAssignee: z.string().optional(),
  taskStatus: z.string().optional(),
  subtasks: z
    .array(
      z.object({
        taskName: z.string().min(1, "Task name is required"),
        taskDesc: z.string().optional(),
        taskDueDate: z.string().optional(),
        taskPriority: z.string().optional(),
        taskAssignee: z.string().optional(),
        taskStatus: z.string().optional(),
        taskOrder: z.number(),
      })
    )
    .optional(),
  notes: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      console.log("Unauthorized access attempt");
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get the user ID from the session to use as creator
    const creatorId = session.user.id;

    const body = await req.json();
    const validatedData = taskSchema.parse(body);

    // Convert date string to Date object if provided
    const taskDueDate = validatedData.taskDueDate
      ? new Date(validatedData.taskDueDate)
      : undefined;

    // Handle subtasks - set only first subtask as active, others as pending
    if (validatedData.subtasks && validatedData.subtasks.length > 0) {
      // Sort by taskOrder to ensure we're getting the first one
      const sortedSubtasks = [...validatedData.subtasks].sort(
        (a, b) => a.taskOrder - b.taskOrder
      );

      // Set first subtask to in-progress, others to pending
      for (let i = 0; i < sortedSubtasks.length; i++) {
        if (i === 0) {
          // First subtask is in-progress
          sortedSubtasks[i].taskStatus = "in-progress";
        } else {
          // Other subtasks are pending
          sortedSubtasks[i].taskStatus = "pending";
        }
      }

      // Always use first subtask's assignee for parent
      const initialAssignee = sortedSubtasks[0].taskAssignee;

      // Create the parent task
      const task = await prisma.task.create({
        data: {
          taskName: validatedData.taskName,
          taskDesc: validatedData.taskDesc,
          taskDueDate,
          taskPriority: validatedData.taskPriority,
          taskAssignee: initialAssignee, // Always use first subtask's assignee
          caseId: validatedData.caseId,
          timelineItemId: validatedData.timelineItemId,
          taskStatus: "in-progress", // Parent task is in-progress when it has subtasks
          creatorId: creatorId, // Add creator information
          notes: validatedData.notes, // Add notes if provided
        },
      });

      // Create subtasks with updated status values
      const subtaskPromises = sortedSubtasks.map((subtask, index) => {
        const subtaskDueDate = subtask.taskDueDate
          ? new Date(subtask.taskDueDate)
          : undefined;

        return prisma.task.create({
          data: {
            taskName: subtask.taskName,
            taskDesc: subtask.taskDesc,
            taskDueDate: subtaskDueDate,
            taskPriority: subtask.taskPriority,
            taskAssignee: subtask.taskAssignee,
            taskStatus: index === 0 ? "in-progress" : "pending", // First active, rest pending
            parentTaskId: task.taskId,
            taskOrder: index, // Use index as order to ensure sequential ordering
            creatorId: creatorId, // Add creator information
          },
        });
      });

      const createdSubtasks = await Promise.all(subtaskPromises);

      // Create calendar event for the first subtask if it has an assignee and due date
      if (initialAssignee && taskDueDate) {
        await createTaskCalendarEvent(
          task.taskId,
          validatedData.taskName,
          validatedData.taskDesc || "",
          taskDueDate,
          initialAssignee
        );
      }

      // Create calendar events for other subtasks with due dates
      await Promise.all(
        createdSubtasks.map(async (subtask) => {
          if (subtask.taskAssignee && subtask.taskDueDate) {
            await createTaskCalendarEvent(
              subtask.taskId,
              subtask.taskName,
              subtask.taskDesc || "",
              new Date(subtask.taskDueDate),
              subtask.taskAssignee
            );
          }
        })
      );

      return NextResponse.json({ task });
    } else {
      // Regular task without subtasks
      const task = await prisma.task.create({
        data: {
          taskName: validatedData.taskName,
          taskDesc: validatedData.taskDesc,
          taskDueDate,
          taskPriority: validatedData.taskPriority,
          taskAssignee: validatedData.taskAssignee,
          caseId: validatedData.caseId,
          timelineItemId: validatedData.timelineItemId,
          taskStatus: validatedData.taskStatus || "open",
          creatorId: creatorId, // Add creator information
          notes: validatedData.notes, // Add notes if provided
        },
      });

      // Create calendar event if task has an assignee and due date
      if (validatedData.taskAssignee && taskDueDate) {
        await createTaskCalendarEvent(
          task.taskId,
          validatedData.taskName,
          validatedData.taskDesc || "",
          taskDueDate,
          validatedData.taskAssignee
        );
      }

      return NextResponse.json({ task });
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: "Validation error", errors: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Error creating task" },
      { status: 500 }
    );
  }
}

// Helper function to create a calendar event for a task
async function createTaskCalendarEvent(
  taskId: number,
  taskName: string,
  taskDesc: string,
  dueDate: Date,
  assigneeId: string
) {
  try {
    // Get the lawyer's information
    const lawyer = await prisma.lawyer.findUnique({
      where: {
        userId: assigneeId,
      },
      select: {
        lawyerId: true,
      },
    });

    if (!lawyer) return;

    // Create a calendar event for the entire day
    const startOfDay = new Date(dueDate);
    startOfDay.setHours(9, 0, 0, 0); // 9:00 AM

    const endOfDay = new Date(dueDate);
    endOfDay.setHours(17, 0, 0, 0); // 5:00 PM

    // Create event with reference to the task
    await prisma.calendarEvent.create({
      data: {
        id: randomUUID(),
        title: `Task Due: ${taskName}`,
        description: `${taskDesc}\n\nThis event was automatically created from Task #${taskId}.`,
        start: startOfDay,
        end: endOfDay,
        color: "#E57373", // Light red color for task due dates
        eventType: "task",
        visibleToTeam: true,
        userId: assigneeId,
        lawyerId: lawyer.lawyerId,
        taskId: taskId, // Store reference to the task
      },
    });
  } catch (error) {
    console.error("Error creating calendar event for task:", error);
    // Don't throw - we don't want to fail task creation if calendar creation fails
  }
}

export async function GET(req: Request) {
  try {
    const session = await auth.api.getSession({
      query: { disableCookieCache: true },
      headers: req.headers,
    });

    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    // Get the current user's lawyer profile to determine access scope
    const currentLawyer = await prisma.lawyer.findUnique({
      where: { userId: session.user.id },
      include: { lawFirm: true },
    });

    if (!currentLawyer) {
      return NextResponse.json(
        { message: "No lawyer profile found for this user" },
        { status: 404 }
      );
    }

    let tasks = [];

    if (currentLawyer.lawFirm?.organizationId) {
      // If part of an organization, get all tasks from all law firms in the organization
      const lawFirmsInOrg = await prisma.lawFirm.findMany({
        where: { organizationId: currentLawyer.lawFirm.organizationId },
        select: { lawFirmId: true },
      });

      const lawFirmIds = lawFirmsInOrg.map((lf) => lf.lawFirmId);

      // Get all lawyers in these law firms
      const lawyersInOrg = await prisma.lawyer.findMany({
        where: { lawFirmId: { in: lawFirmIds } },
        select: { userId: true },
      });

      const userIdsInOrg = lawyersInOrg.map((lawyer) => lawyer.userId);

      tasks = await prisma.task.findMany({
        where: {
          OR: [
            { taskAssignee: { in: userIdsInOrg } },
            { taskAssignee: null }, // Include unassigned tasks
          ],
        },
        include: {
          case: {
            select: {
              caseId: true,
              caseTitle: true,
              caseLawFirmRelations: { include: { lawFirm: true } },
            },
          },
          timelineItem: { select: { timelineItemId: true, stageName: true } },
          parentTask: {
            select: {
              taskId: true,
              taskName: true,
            },
          },
        },
        orderBy: [{ taskDueDate: "asc" }, { createdAt: "desc" }],
      });
    } else {
      // If not part of an organization, get only tasks from the current law firm
      const lawyersInFirm = await prisma.lawyer.findMany({
        where: { lawFirmId: currentLawyer.lawFirmId },
        select: { userId: true },
      });

      const userIdsInFirm = lawyersInFirm.map((lawyer) => lawyer.userId);

      tasks = await prisma.task.findMany({
        where: {
          OR: [
            { taskAssignee: { in: userIdsInFirm } },
            { taskAssignee: null }, // Include unassigned tasks
          ],
        },
        include: {
          case: {
            select: {
              caseId: true,
              caseTitle: true,
              caseLawFirmRelations: { include: { lawFirm: true } },
            },
          },
          timelineItem: { select: { timelineItemId: true, stageName: true } },
          parentTask: {
            select: {
              taskId: true,
              taskName: true,
            },
          },
        },
        orderBy: [{ taskDueDate: "asc" }, { createdAt: "desc" }],
      });
    }

    // For each task, fetch the assignee's user data if assigned
    const tasksWithAssigneeInfo = await Promise.all(
      tasks.map(async (task) => {
        let assignee = null;

        if (task.taskAssignee) {
          const user = await prisma.user.findUnique({
            where: { id: task.taskAssignee },
            select: { id: true, name: true, email: true, image: true },
          });

          const lawyer = await prisma.lawyer.findFirst({
            where: { userId: task.taskAssignee },
            include: { lawFirm: true },
          });

          assignee = {
            user,
            lawFirm: lawyer?.lawFirm,
          };
        }

        return {
          ...task,
          assignee,
        };
      })
    );

    return NextResponse.json({ tasks: tasksWithAssigneeInfo });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    return NextResponse.json(
      { message: "Error fetching tasks" },
      { status: 500 }
    );
  }
}
