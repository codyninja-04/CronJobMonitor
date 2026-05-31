import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUserId } from "@/lib/session";
import { computeStatus, nextExpectedAt, STATUS_META } from "@/lib/status";
import { relativeTime, absoluteTime, humanInterval, formatDuration } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import UptimeBar from "@/components/UptimeBar";
import ResponseTimeChart from "@/components/ResponseTimeChart";
import PingHistory from "@/components/PingHistory";
import AlertConfig from "@/components/AlertConfig";
import CopyField from "@/components/CopyField";
import MonitorControls from "@/components/MonitorControls";
import styles from "./monitor.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const monitor = await prisma.monitor.findUnique({
    where: { id: params.id },
    select: { name: true },
  });
  return { title: monitor ? `${monitor.name} · Cron Job Monitor` : "Monitor" };
}

export default async function MonitorDetailPage({ params }) {
  const userId = await getCurrentUserId();

  const monitor = await prisma.monitor.findUnique({
    where: { id: params.id },
    include: {
      alerts: { orderBy: { createdAt: "asc" } },
      pings: { orderBy: { receivedAt: "desc" }, take: 100 },
    },
  });

  if (!monitor || monitor.userId !== userId) notFound();

  const status = computeStatus(monitor);
  const next = nextExpectedAt(monitor);
  const baseUrl = process.env.NEXTAUTH_URL?.replace(/\/$/, "") || "";
  const pingUrl = `${baseUrl}/api/ping/${monitor.token}`;
  const badgeUrl = `${baseUrl}/api/badge/${monitor.token}`;
  const badgeMarkdown = `![${monitor.name} uptime](${badgeUrl})`;

  return (
    <div>
      <Link href="/dashboard" className={styles.back}>
        ← All monitors
      </Link>

      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>{monitor.name}</h1>
          <p className={styles.sub}>
            {humanInterval(monitor.intervalHours)} · {monitor.graceMins} min grace
          </p>
        </div>
        <div className={styles.headerRight}>
          <StatusBadge status={status} />
          <MonitorControls monitorId={monitor.id} paused={monitor.status === "paused"} />
        </div>
      </div>

      <div className={`panel ${styles.statusNote} ${styles[STATUS_META[status].tone]}`}>
        {STATUS_META[status].description}
        {next && status !== "paused" && (
          <span className="faint">
            {" · "}
            {new Date() > next ? "overdue since " : "next expected "}
            {relativeTime(next)}
          </span>
        )}
      </div>

      <div className={styles.metrics}>
        <Metric label="Last ping" value={monitor.lastPingAt ? relativeTime(monitor.lastPingAt) : "Never"} hint={monitor.lastPingAt ? absoluteTime(monitor.lastPingAt) : null} />
        <Metric label="Last run time" value={formatDuration(monitor.lastDurationMs)} />
        <Metric label="Total pings" value={monitor.pings.length >= 100 ? "100+" : monitor.pings.length} />
        <Metric label="Created" value={relativeTime(monitor.createdAt)} hint={absoluteTime(monitor.createdAt)} />
      </div>

      <section className={`panel ${styles.section}`}>
        <UptimeBar pings={monitor.pings} createdAt={monitor.createdAt} />
      </section>

      <section className={`panel ${styles.section}`}>
        <h2 className={styles.sectionTitle}>Response time</h2>
        <ResponseTimeChart pings={monitor.pings} />
      </section>

      <section className={`panel ${styles.section}`}>
        <h2 className={styles.sectionTitle}>Ping URL</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Call this on success at the end of your job (GET or POST). Append{" "}
          <code>?duration_ms=1234</code> to track run time.
        </p>
        <CopyField value={pingUrl} />
      </section>

      <section className={`panel ${styles.section}`}>
        <h2 className={styles.sectionTitle}>Embeddable badge</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Drop this live uptime badge into a README or status page.
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={badgeUrl} alt={`${monitor.name} uptime`} style={{ height: 20, marginBottom: 12 }} />
        <CopyField value={badgeMarkdown} label="Markdown" />
      </section>

      <section className={`panel ${styles.section}`}>
        <h2 className={styles.sectionTitle}>Alerts</h2>
        <AlertConfig monitorId={monitor.id} alerts={monitor.alerts} />
      </section>

      <section className={`panel ${styles.section}`}>
        <h2 className={styles.sectionTitle}>Ping history</h2>
        <PingHistory pings={monitor.pings} />
      </section>
    </div>
  );
}

function Metric({ label, value, hint }) {
  return (
    <div className={`panel ${styles.metric}`}>
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricValue} title={hint || undefined}>
        {value}
      </span>
    </div>
  );
}
