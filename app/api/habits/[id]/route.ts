import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const month = searchParams.get("month");

    const habit = await prisma.habit.findFirst({
      where: { id, userId: user.id },
      select: { id: true },
    });
    if (!habit) return NextResponse.json({ error: "Habit not found" }, { status: 404 });

    const where: { habitId: string; date?: { gte: string; lte: string } } = { habitId: id };
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      where.date = { gte: `${month}-01`, lte: `${month}-31` };
    }

    const logs = await prisma.habitLog.findMany({
      where,
      orderBy: { date: "asc" },
    });

    return NextResponse.json({ logs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const existing = await prisma.habit.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "Habit not found" }, { status: 404 });

    const habit = await prisma.habit.update({
      where: { id },
      data: {
        title: body.title !== undefined ? body.title.trim() : undefined,
        icon: body.icon !== undefined ? body.icon : undefined,
        color: body.color !== undefined ? body.color : undefined,
        frequency: body.frequency !== undefined ? body.frequency : undefined,
        targetDays: body.targetDays !== undefined ? Number(body.targetDays) : undefined,
        goalType: body.goalType !== undefined ? body.goalType : undefined,
        goalValue: body.goalValue !== undefined ? (body.goalValue === null ? null : Number(body.goalValue)) : undefined,
        goalUnit: body.goalUnit !== undefined ? (body.goalUnit === null ? null : String(body.goalUnit).trim()) : undefined,
        sectionId: body.sectionId !== undefined ? (body.sectionId === "" ? null : body.sectionId) : undefined,
        status: body.status !== undefined ? body.status : undefined,
        encouragement: body.encouragement !== undefined ? (body.encouragement === null ? null : String(body.encouragement).trim()) : undefined,
        reminderTime: body.reminderTime !== undefined ? (body.reminderTime === null ? null : String(body.reminderTime).trim()) : undefined,
        reminderEnabled: body.reminderEnabled !== undefined ? Boolean(body.reminderEnabled) : undefined,
        order: body.order !== undefined ? Number(body.order) : undefined,
      },
      include: {
        section: true,
        logs: {
          orderBy: { date: "desc" },
          take: 30,
        },
      },
    });

    return NextResponse.json({ habit });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    const existing = await prisma.habit.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "Habit not found" }, { status: 404 });

    await prisma.habit.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
