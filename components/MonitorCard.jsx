import Link from "next/link";
import StatusBadge from "./StatusBadge";
import { relativeTime, humanInterval } from "@/lib/format";
import { nextExpectedAt } from "@/lib/status";
import styles from "./MonitorCard.module.css";

export default function MonitorCard({ monitor }) {
  const next = nextExpectedAt(monitor);
  const overdue = next && new Date() > next && monitor.status !== "paused";

  return (
    <Link href={`/monitors/${monitor.id}`} className={`panel ${styles.card}`}>
      <div className={styles.top}>
        <h3 className={styles.name}>{monitor.name}</h3>
        <StatusBadge status={monitor.status} size="sm" />
      </div>

      <dl className={styles.meta}>
        <div>
          <dt>Last ping</dt>
          <dd>{monitor.lastPingAt ? relativeTime(monitor.lastPingAt) : "—"}</dd>
        </div>
        <div>
          <dt>Schedule</dt>
          <dd>{humanInterval(monitor.intervalHours)}</dd>
        </div>
        <div>
          <dt>{overdue ? "Overdue since" : "Next expected"}</dt>
          <dd className={overdue ? styles.overdue : ""}>
            {next ? relativeTime(next) : "after first ping"}
          </dd>
        </div>
      </dl>
    </Link>
  );
}
