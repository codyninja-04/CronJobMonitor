// Pure, side-effect-free metric helpers shared across the UI and the public
// badge endpoint. Keeping uptime/duration math in one place means the dashboard,
// the status page, and the embeddable badge all report identical numbers.

import { startOfDay, subDays, format } from "date-fns";

/**
 * Daily uptime history over the last `days` days.
 *
 * Each segment is one calendar day with a tone:
 *   - "ok"   → received at least one ping that day
 *   - "bad"  → monitor existed that day but received no ping
 *   - "idle" → before the monitor was created (not counted)
 *
 * @returns {{segments: Array<{key:string,tone:string,label:string}>, uptime:number|null, okDays:number, trackedDays:number}}
 */
export function uptimeSegments(pings = [], createdAt, days = 90) {
  const today = startOfDay(new Date());
  const created = createdAt ? startOfDay(new Date(createdAt)) : today;

  // Bucket pings by day key for O(n) lookup.
  const pingDays = new Set(
    pings.map((p) => format(startOfDay(new Date(p.receivedAt)), "yyyy-MM-dd"))
  );

  const segments = [];
  let okDays = 0;
  let trackedDays = 0;

  for (let i = days - 1; i >= 0; i--) {
    const day = subDays(today, i);
    const key = format(day, "yyyy-MM-dd");
    let tone = "idle";
    if (day >= created) {
      trackedDays += 1;
      if (pingDays.has(key)) {
        tone = "ok";
        okDays += 1;
      } else {
        tone = "bad";
      }
    }
    segments.push({ key, tone, label: format(day, "MMM d, yyyy") });
  }

  const uptime = trackedDays > 0 ? Math.round((okDays / trackedDays) * 100) : null;
  return { segments, uptime, okDays, trackedDays };
}

/**
 * Response-time statistics from a monitor's pings.
 *
 * Accepts pings in any order and ignores those that never reported a duration.
 * Returns a chronological series (oldest → newest) plus summary statistics.
 *
 * @returns {{count:number, series:Array<{receivedAt:Date|string, ms:number}>, avg:number|null, p95:number|null, min:number|null, max:number|null, latest:number|null}}
 */
export function durationStats(pings = []) {
  const series = pings
    .filter((p) => p.durationMs != null && Number.isFinite(p.durationMs))
    .map((p) => ({ receivedAt: p.receivedAt, ms: p.durationMs }))
    .sort((a, b) => new Date(a.receivedAt) - new Date(b.receivedAt));

  if (series.length === 0) {
    return { count: 0, series: [], avg: null, p95: null, min: null, max: null, latest: null };
  }

  const values = series.map((d) => d.ms);
  const sorted = [...values].sort((a, b) => a - b);
  const avg = Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);

  return {
    count: series.length,
    series,
    avg,
    p95: percentile(sorted, 95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    latest: series[series.length - 1].ms,
  };
}

// Nearest-rank percentile on an ascending-sorted array.
function percentile(sortedAsc, p) {
  if (sortedAsc.length === 0) return null;
  const rank = Math.ceil((p / 100) * sortedAsc.length);
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, rank - 1));
  return sortedAsc[idx];
}
