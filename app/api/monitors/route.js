import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import prisma from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import { computeStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

// GET /api/monitors — all monitors for the authenticated user, with live status.
export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const monitors = await prisma.monitor.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { pings: true } } },
  });

  const now = new Date();
  const withStatus = monitors.map((m) => ({
    ...m,
    status: computeStatus(m, now),
  }));

  return NextResponse.json({ monitors: withStatus });
}

// POST /api/monitors — create a monitor and return its ping URL.
export async function POST(request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = body?.name?.trim();
  const intervalHours = Math.round(Number(body?.intervalHours));
  const graceMins = body?.graceMins != null ? Math.round(Number(body.graceMins)) : 10;

  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }
  if (!Number.isFinite(intervalHours) || intervalHours < 1) {
    return NextResponse.json(
      { error: "Interval must be a whole number of hours (minimum 1)." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(graceMins) || graceMins < 0) {
    return NextResponse.json({ error: "Grace period must be 0 or more minutes." }, { status: 400 });
  }

  const monitor = await prisma.monitor.create({
    data: {
      name,
      intervalHours,
      graceMins,
      token: nanoid(16),
      userId,
    },
  });

  const baseUrl = new URL(request.url).origin;
  return NextResponse.json(
    { monitor, pingUrl: `${baseUrl}/api/ping/${monitor.token}` },
    { status: 201 }
  );
}
