import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export const dynamic = "force-dynamic";

// Duplicate pings inside this window are treated as retries and ignored.
const DEDUPE_WINDOW_MS = 60 * 1000;

async function handlePing(request, { params }) {
  const { token } = params;

  // Optional response-time reporting: /api/ping/<token>?duration_ms=1234
  const url = new URL(request.url);
  const durationRaw = url.searchParams.get("duration_ms") ?? url.searchParams.get("rt");
  const durationMs = durationRaw != null ? Math.max(0, Math.round(Number(durationRaw))) : null;
  const validDuration = Number.isFinite(durationMs) ? durationMs : null;

  try {
    const monitor = await prisma.monitor.findUnique({ where: { token } });

    if (!monitor) {
      return NextResponse.json(
        { error: "Monitor not found. Check your ping URL." },
        { status: 404 }
      );
    }

    const now = new Date();

    // Idempotency: ignore a ping that lands within the dedupe window of the last.
    const isDuplicate =
      monitor.lastPingAt &&
      now.getTime() - new Date(monitor.lastPingAt).getTime() < DEDUPE_WINDOW_MS;

    if (!isDuplicate) {
      const source =
        request.headers.get("x-forwarded-for") ||
        request.headers.get("user-agent") ||
        null;

      await prisma.$transaction([
        prisma.ping.create({
          data: {
            monitorId: monitor.id,
            receivedAt: now,
            durationMs: validDuration,
            source: source?.slice(0, 255) ?? null,
          },
        }),
        prisma.monitor.update({
          where: { id: monitor.id },
          data: {
            lastPingAt: now,
            lastDurationMs: validDuration ?? monitor.lastDurationMs,
            status: "healthy",
          },
        }),
      ]);
    }

    return NextResponse.json({
      status: isDuplicate ? "ignored_duplicate" : "ok",
      monitor: monitor.name,
      receivedAt: now.toISOString(),
    });
  } catch (err) {
    // Never block the caller's cron job on a database hiccup. We acknowledge
    // the heartbeat with 200 so the job doesn't treat the monitor as down.
    console.error("[ping] failed to record heartbeat:", err);
    return NextResponse.json(
      { status: "accepted", note: "Heartbeat acknowledged; recording was deferred." },
      { status: 200 }
    );
  }
}

export const GET = handlePing;
export const POST = handlePing;
