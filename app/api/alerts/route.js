import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";

export const dynamic = "force-dynamic";

const SLACK_RE = /^https:\/\/hooks\.slack\.com\/services\//;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/alerts — attach an alert channel to a monitor the caller owns.
export async function POST(request) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { monitorId, channel } = body;
  const target = body?.target?.trim();

  if (channel !== "slack" && channel !== "email") {
    return NextResponse.json({ error: "Channel must be 'slack' or 'email'." }, { status: 400 });
  }
  if (!target) {
    return NextResponse.json({ error: "A target is required." }, { status: 400 });
  }
  if (channel === "slack" && !SLACK_RE.test(target)) {
    return NextResponse.json({ error: "Enter a valid Slack incoming webhook URL." }, { status: 400 });
  }
  if (channel === "email" && !EMAIL_RE.test(target)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const monitor = await prisma.monitor.findUnique({ where: { id: monitorId } });
  if (!monitor || monitor.userId !== userId) {
    return NextResponse.json({ error: "Monitor not found." }, { status: 404 });
  }

  const alert = await prisma.alert.create({
    data: { monitorId, channel, target },
  });
  return NextResponse.json({ alert }, { status: 201 });
}

// DELETE /api/alerts?id=<alertId>
export async function DELETE(request) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Alert id is required." }, { status: 400 });

  const alert = await prisma.alert.findUnique({ where: { id }, include: { monitor: true } });
  if (!alert || alert.monitor.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.alert.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
