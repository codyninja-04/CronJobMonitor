import { NextResponse } from "next/server";
import { checkMonitors } from "@/lib/scheduler";

export const dynamic = "force-dynamic";
// Allow up to a minute — alert dispatch makes outbound HTTP/SMTP calls.
export const maxDuration = 60;

// Invoked by Vercel Cron every 5 minutes (see vercel.json). Vercel sends the
// CRON_SECRET as a Bearer token; we reject anything else so the endpoint can't
// be triggered by the public.
function authorized(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // no secret configured → allow (self-host/dev)
  const header = request.headers.get("authorization");
  return header === `Bearer ${secret}`;
}

async function run(request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const result = await checkMonitors();
  return NextResponse.json({ ok: true, ...result });
}

export const GET = run;
export const POST = run;
