// Pure status helpers shared by the scheduler, the API, and the UI.
// Keeping these free of side effects means the same logic decides what the
// dashboard shows and what the missed-ping detector alerts on.

/**
 * When is a monitor next expected to ping, given its last ping?
 * Returns null for monitors that have never pinged.
 */
export function nextExpectedAt(monitor) {
  if (!monitor.lastPingAt) return null;
  const last = new Date(monitor.lastPingAt).getTime();
  return new Date(last + monitor.intervalHours * 60 * 60 * 1000);
}

/**
 * The deadline after which a monitor is considered missed (interval + grace).
 */
export function deadlineAt(monitor) {
  const next = nextExpectedAt(monitor);
  if (!next) return null;
  return new Date(next.getTime() + monitor.graceMins * 60 * 1000);
}

/**
 * Compute the live status of a monitor at a given instant.
 *
 * - paused  → respected as-is (user disabled it)
 * - waiting → never pinged
 * - healthy → before the next-expected time
 * - late    → past expected, but within ~1 interval of grace
 * - down    → more than one full interval past the deadline
 */
export function computeStatus(monitor, now = new Date()) {
  if (monitor.status === "paused") return "paused";
  if (!monitor.lastPingAt) return "waiting";

  const deadline = deadlineAt(monitor);
  if (now <= deadline) return "healthy";

  // How far past the deadline are we, measured in whole intervals?
  const intervalMs = monitor.intervalHours * 60 * 60 * 1000;
  const overdueMs = now.getTime() - deadline.getTime();
  return overdueMs > intervalMs ? "down" : "late";
}

export const STATUS_META = {
  healthy: { label: "Healthy", tone: "ok", description: "Pinged on time" },
  late: { label: "Late", tone: "warn", description: "Overdue — past grace period" },
  down: { label: "Down", tone: "bad", description: "No ping for over a full interval" },
  waiting: { label: "Waiting", tone: "idle", description: "Never pinged yet" },
  paused: { label: "Paused", tone: "idle", description: "Monitoring disabled" },
};
