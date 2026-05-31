import { durationStats } from "@/lib/metrics";
import { formatDuration, shortTime } from "@/lib/format";
import styles from "./ResponseTimeChart.module.css";

// SVG coordinate system. The chart scales to its container via the viewBox
// while strokes stay crisp thanks to vector-effect="non-scaling-stroke".
const VB_W = 1000;
const VB_H = 220;
const PAD_X = 10;
const PAD_TOP = 16;
const PAD_BOTTOM = 10;
const PLOT_W = VB_W - PAD_X * 2;
const PLOT_H = VB_H - PAD_TOP - PAD_BOTTOM;

/**
 * Per-monitor response-time chart. Reads the `durationMs` already captured on
 * each ping (via `?duration_ms=` on the heartbeat) and renders an area chart
 * of the last N runs plus avg / p95 / max summary stats.
 */
export default function ResponseTimeChart({ pings = [] }) {
  const { count, series, avg, p95, max, latest } = durationStats(pings);

  if (count === 0) {
    return (
      <div className={styles.empty}>
        <p className="muted">No response-time data yet.</p>
        <p className="faint">
          Append <code>?duration_ms=1234</code> to your ping URL to track how long each run
          takes.
        </p>
      </div>
    );
  }

  // Headroom above the tallest bar so the peak isn't flush with the top edge.
  const domainMax = Math.max(max, 1) * 1.08;
  const n = series.length;

  const x = (i) => (n === 1 ? PAD_X + PLOT_W / 2 : PAD_X + (i / (n - 1)) * PLOT_W);
  const y = (ms) => PAD_TOP + PLOT_H - (ms / domainMax) * PLOT_H;
  const baseline = PAD_TOP + PLOT_H;

  const points = series.map((d, i) => ({ ...d, cx: x(i), cy: y(d.ms) }));
  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.cx} ${p.cy}`).join(" ");
  const areaPath =
    n === 1
      ? "" // a single point has no area to fill
      : `${linePath} L${points[n - 1].cx} ${baseline} L${points[0].cx} ${baseline} Z`;

  const p95Y = y(p95);
  // Only mark individual points when sparse enough to stay legible.
  const showDots = n <= 60;

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <span className="eyebrow">Response time · last {count} runs</span>
        <span className={styles.latest}>
          {formatDuration(latest)} <span className="faint">latest</span>
        </span>
      </div>

      <div className={styles.stats}>
        <Stat label="avg" value={formatDuration(avg)} />
        <Stat label="p95" value={formatDuration(p95)} />
        <Stat label="max" value={formatDuration(max)} />
      </div>

      <svg
        className={styles.chart}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        aria-label={`Response time over the last ${count} runs. Average ${formatDuration(
          avg
        )}, 95th percentile ${formatDuration(p95)}, peak ${formatDuration(max)}.`}
      >
        {areaPath && <path d={areaPath} className={styles.area} />}

        {/* p95 reference line */}
        {n > 1 && (
          <line
            x1={PAD_X}
            x2={VB_W - PAD_X}
            y1={p95Y}
            y2={p95Y}
            className={styles.p95Line}
            vectorEffect="non-scaling-stroke"
          />
        )}

        <path d={linePath} className={styles.line} vectorEffect="non-scaling-stroke" fill="none" />

        {showDots &&
          points.map((p, i) => (
            <circle key={i} cx={p.cx} cy={p.cy} r={5} className={styles.dot}>
              <title>{`${shortTime(p.receivedAt)} — ${formatDuration(p.ms)}`}</title>
            </circle>
          ))}
      </svg>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}
