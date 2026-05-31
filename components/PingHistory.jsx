import { absoluteTime, relativeTime, formatDuration } from "@/lib/format";
import styles from "./PingHistory.module.css";

export default function PingHistory({ pings = [] }) {
  if (pings.length === 0) {
    return (
      <div className={styles.empty}>
        <p className="muted">No pings received yet.</p>
        <p className="faint">
          As soon as your job calls its ping URL, heartbeats will appear here.
        </p>
      </div>
    );
  }

  return (
    <ul className={styles.list}>
      {pings.map((ping) => (
        <li key={ping.id} className={styles.row}>
          <span className={styles.dot} aria-hidden />
          <div className={styles.main}>
            <span className={styles.time} title={absoluteTime(ping.receivedAt)}>
              {relativeTime(ping.receivedAt)}
            </span>
            <span className="faint mono">{absoluteTime(ping.receivedAt)}</span>
          </div>
          {ping.durationMs != null && (
            <span className={styles.duration} title="Reported run time">
              {formatDuration(ping.durationMs)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
