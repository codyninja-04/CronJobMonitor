import { uptimeSegments } from "@/lib/metrics";
import styles from "./UptimeBar.module.css";

/**
 * 90-day uptime history. Each segment is one day:
 *   ok   → at least one ping that day
 *   bad  → monitor existed that day but received no ping
 *   idle → before the monitor was created
 *
 * The day-bucketing math lives in lib/metrics so the public badge reports the
 * exact same uptime number this bar renders.
 */
export default function UptimeBar({ pings = [], createdAt, days = 90 }) {
  const { segments, uptime } = uptimeSegments(pings, createdAt, days);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <span className="eyebrow">Last {days} days</span>
        {uptime != null && (
          <span className={styles.pct}>
            {uptime}% <span className="faint">uptime</span>
          </span>
        )}
      </div>
      <div className={styles.bar} role="img" aria-label={`${uptime ?? 0}% uptime over ${days} days`}>
        {segments.map((s) => (
          <span
            key={s.key}
            className={`${styles.seg} ${styles[s.tone]}`}
            title={
              s.tone === "idle"
                ? `${s.label} — not yet monitored`
                : `${s.label} — ${s.tone === "ok" ? "pinged" : "no ping"}`
            }
          />
        ))}
      </div>
    </div>
  );
}
