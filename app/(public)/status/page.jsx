import prisma from "@/lib/db";
import { computeStatus } from "@/lib/status";
import { relativeTime } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import UptimeBar from "@/components/UptimeBar";
import styles from "./status.module.css";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "System status · Cron Job Monitor",
  description: "Live health of all monitored cron jobs.",
};

export default async function StatusPage() {
  // Public, read-only view. Only safe fields are exposed — never tokens.
  const monitorsRaw = await prisma.monitor.findMany({
    orderBy: { name: "asc" },
    include: { pings: { orderBy: { receivedAt: "desc" }, take: 100 } },
  });

  const now = new Date();
  const monitors = monitorsRaw.map((m) => ({ ...m, status: computeStatus(m, now) }));

  const allHealthy =
    monitors.length > 0 &&
    monitors.every((m) => m.status === "healthy" || m.status === "waiting" || m.status === "paused");
  const anyDown = monitors.some((m) => m.status === "down" || m.status === "late");

  const headline = monitors.length === 0
    ? "No monitors configured"
    : anyDown
      ? "Some jobs are not reporting"
      : allHealthy
        ? "All systems operational"
        : "Monitoring active";

  return (
    <div className={styles.wrap}>
      <header className={styles.header}>
        <span className="eyebrow">System status</span>
        <div className={styles.headline}>
          <span
            className={`${styles.beacon} ${anyDown ? styles.bad : allHealthy ? styles.ok : styles.idle}`}
            aria-hidden
          />
          <h1>{headline}</h1>
        </div>
        <p className="faint">Updated {relativeTime(now)}</p>
      </header>

      {monitors.length === 0 ? (
        <div className={`panel ${styles.empty}`}>
          <p className="muted">Nothing to report yet.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {monitors.map((m) => (
            <div key={m.id} className={`panel ${styles.row}`}>
              <div className={styles.rowTop}>
                <div>
                  <h2 className={styles.name}>{m.name}</h2>
                  <p className="faint" style={{ margin: "2px 0 0", fontSize: 13 }}>
                    Last check-in {m.lastPingAt ? relativeTime(m.lastPingAt) : "never"}
                  </p>
                </div>
                <StatusBadge status={m.status} size="sm" />
              </div>
              <UptimeBar pings={m.pings} createdAt={m.createdAt} />
            </div>
          ))}
        </div>
      )}

      <footer className={styles.footer}>
        Powered by <strong>Cron Job Monitor</strong>
      </footer>
    </div>
  );
}
