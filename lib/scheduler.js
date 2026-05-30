import prisma from "@/lib/db";
import { computeStatus } from "@/lib/status";
import { dispatchAlerts } from "@/lib/alerts";

// One hour cooldown between alerts for the same monitor, so a prolonged
// outage produces one notification — not one every check cycle.
const ALERT_COOLDOWN_MS = 60 * 60 * 1000;

function resolveBaseUrl() {
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL.replace(/\/$/, "");
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

/**
 * Scan every monitor, recompute its live status, persist changes, and fire
 * alerts for monitors that have just gone late/down (respecting the cooldown).
 *
 * Safe to run repeatedly and concurrently-ish: status writes are idempotent
 * and alerts are gated by lastAlertAt.
 *
 * @returns {Promise<{checked:number, changed:number, alerted:number}>}
 */
export async function checkMonitors() {
  const now = new Date();
  const baseUrl = resolveBaseUrl();

  const monitors = await prisma.monitor.findMany({
    where: { status: { not: "paused" } },
    include: { alerts: true },
  });

  let changed = 0;
  let alerted = 0;

  for (const monitor of monitors) {
    const nextStatus = computeStatus(monitor, now);
    const isUnhealthy = nextStatus === "late" || nextStatus === "down";
    const cooledDown =
      !monitor.lastAlertAt ||
      now.getTime() - new Date(monitor.lastAlertAt).getTime() > ALERT_COOLDOWN_MS;

    const data = {};
    if (nextStatus !== monitor.status) {
      data.status = nextStatus;
      if (process.env.NODE_ENV === "development") {
        console.log(`[scheduler] ${monitor.name}: ${monitor.status} → ${nextStatus}`);
      }
    }

    if (isUnhealthy && cooledDown) {
      // Use the freshly computed status in the notification payload.
      await dispatchAlerts({ ...monitor, status: nextStatus }, baseUrl);
      data.lastAlertAt = now;
      alerted += 1;
    }

    if (Object.keys(data).length > 0) {
      await prisma.monitor.update({ where: { id: monitor.id }, data });
      if (data.status) changed += 1;
    }
  }

  return { checked: monitors.length, changed, alerted };
}

// ─── Standalone loop (self-hosting outside Vercel) ──────────────────────────
// On Vercel, /api/check-monitors is invoked by a platform cron instead.
let timer = null;

export function startScheduler(intervalMs = 5 * 60 * 1000) {
  if (timer) return timer;
  console.log(`[scheduler] started — checking every ${intervalMs / 1000}s`);
  timer = setInterval(() => {
    checkMonitors().catch((err) => console.error("[scheduler] check failed:", err));
  }, intervalMs);
  return timer;
}

export function stopScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
