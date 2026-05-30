import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import { computeStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

// Confirms the monitor exists AND belongs to the caller. Returns the monitor or null.
async function ownedMonitor(id, userId) {
  const monitor = await prisma.monitor.findUnique({ where: { id } });
  if (!monitor || monitor.userId !== userId) return null;
  return monitor;
}

// GET /api/monitors/:id — detail + recent pings.
export async function GET(_request, { params }) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const monitor = await prisma.monitor.findUnique({
    where: { id: params.id },
    include: {
      alerts: true,
      pings: { orderBy: { receivedAt: "desc" }, take: 100 },
    },
  });

  if (!monitor || monitor.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ monitor: { ...monitor, status: computeStatus(monitor) } });
}

// PATCH /api/monitors/:id — update name/interval/grace, or pause/resume.
export async function PATCH(request, { params }) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const monitor = await ownedMonitor(params.id, userId);
  if (!monitor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const data = {};
  if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
  if (body.intervalHours != null) {
    const v = Math.round(Number(body.intervalHours));
    if (!Number.isFinite(v) || v < 1) {
      return NextResponse.json({ error: "Invalid interval." }, { status: 400 });
    }
    data.intervalHours = v;
  }
  if (body.graceMins != null) {
    const v = Math.round(Number(body.graceMins));
    if (!Number.isFinite(v) || v < 0) {
      return NextResponse.json({ error: "Invalid grace period." }, { status: 400 });
    }
    data.graceMins = v;
  }
  if (typeof body.paused === "boolean") {
    // Resuming a monitor that has pinged returns it to its computed state.
    data.status = body.paused
      ? "paused"
      : computeStatus({ ...monitor, status: "waiting" });
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  const updated = await prisma.monitor.update({ where: { id: monitor.id }, data });
  return NextResponse.json({ monitor: updated });
}

// DELETE /api/monitors/:id
export async function DELETE(_request, { params }) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const monitor = await ownedMonitor(params.id, userId);
  if (!monitor) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.monitor.delete({ where: { id: monitor.id } });
  return NextResponse.json({ ok: true });
}
