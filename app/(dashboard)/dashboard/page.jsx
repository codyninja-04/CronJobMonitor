import Link from "next/link";
import prisma from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import { computeStatus } from "@/lib/status";
import MonitorCard from "@/components/MonitorCard";
import styles from "./dashboard.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Monitors · Cron Job Monitor" };

export default async function DashboardPage() {
  const userId = await getCurrentUserId();
  const monitorsRaw = await prisma.monitor.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const monitors = monitorsRaw.map((m) => ({ ...m, status: computeStatus(m, now) }));

  const counts = monitors.reduce(
    (acc, m) => {
      acc.total += 1;
      if (m.status === "down" || m.status === "late") acc.failing += 1;
      else if (m.status === "healthy") acc.healthy += 1;
      else acc.idle += 1;
      return acc;
    },
    { total: 0, healthy: 0, failing: 0, idle: 0 }
  );

  return (
    <div>
      <div className={styles.header}>
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1 className={styles.title}>Your monitors</h1>
        </div>
        <Link href="/new" className="btn btn-primary">
          + New monitor
        </Link>
      </div>

      {monitors.length > 0 && (
        <div className={styles.stats}>
          <Stat label="Total" value={counts.total} />
          <Stat label="Healthy" value={counts.healthy} tone="ok" />
          <Stat label="Failing" value={counts.failing} tone={counts.failing ? "bad" : undefined} />
          <Stat label="Idle" value={counts.idle} tone="idle" />
        </div>
      )}

      {monitors.length === 0 ? (
        <div className={`panel ${styles.empty}`}>
          <h2 className={styles.emptyTitle}>No monitors yet</h2>
          <p className="muted">
            Create your first monitor, then add one line to your cron job. We&apos;ll tell
            you the moment it stops checking in.
          </p>
          <Link href="/new" className="btn btn-primary">
            Create a monitor
          </Link>
        </div>
      ) : (
        <div className={styles.grid}>
          {monitors.map((m) => (
            <MonitorCard key={m.id} monitor={m} />
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`panel ${styles.stat}`}>
      <span className={styles.statLabel}>{label}</span>
      <span className={`${styles.statValue} ${tone ? styles[tone] : ""}`}>{value}</span>
    </div>
  );
}
