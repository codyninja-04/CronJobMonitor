import Link from "next/link";
import styles from "./landing.module.css";

const FEATURES = [
  {
    title: "One line per job",
    body: "Append a curl to your cron entry. No agents, no SDKs, no dependencies on the job itself.",
  },
  {
    title: "Missed-ping detection",
    body: "A scheduled watcher checks every monitor. Cross the interval plus grace and you hear about it.",
  },
  {
    title: "Slack & email alerts",
    body: "Instant notifications with a one-hour cooldown so a long outage never floods your channel.",
  },
  {
    title: "Public status page",
    body: "Share a clean, auth-free uptime page with your team or your clients.",
  },
  {
    title: "Response-time tracking",
    body: "Report run time on each ping and catch jobs that slow down before they fail outright.",
  },
  {
    title: "Self-hostable",
    body: "Auth, dashboard, API and status page in one Next.js codebase. Deploy free on Vercel + Supabase.",
  },
];

export default function LandingPage() {
  return (
    <div>
      <nav className={`container ${styles.topnav}`}>
        <span className={styles.brand}>
          <span className={styles.pulse} aria-hidden />
          Cron Job Monitor
        </span>
        <div className={styles.navLinks}>
          <Link href="/status" className="btn btn-ghost btn-sm">
            Status page
          </Link>
          <Link href="/login" className="btn btn-sm">
            Sign in
          </Link>
        </div>
      </nav>

      <header className={`container ${styles.hero}`}>
        <span className={styles.tag}>Self-hostable cron monitoring</span>
        <h1 className={styles.h1}>
          Know the moment a job <span className={styles.dim}>silently dies.</span>
        </h1>
        <p className={styles.lede}>
          Cron jobs fail without a sound — no error, no alert, just stale data the next
          morning. Each job pings a URL when it finishes. If a ping goes missing, you get
          told. That&apos;s it.
        </p>

        <div className={styles.cta}>
          <Link href="/register" className="btn btn-primary">
            Start monitoring — free
          </Link>
          <Link href="/login" className="btn">
            Sign in
          </Link>
        </div>

        <div className={styles.terminal}>
          <div className={styles.terminalBar}>
            <span /> <span /> <span />
            <em>crontab</em>
          </div>
          <pre className={styles.terminalBody}>
            <code>
              <span className={styles.comment}># run the backup, then check in</span>
              {"\n"}0 2 * * * /scripts/backup.sh{" "}
              <span className={styles.amp}>&amp;&amp;</span>{" "}
              <span className={styles.cmd}>curl</span> -fsS \{"\n"}
              {"  "}https://your-app.vercel.app/api/ping/
              <span className={styles.token}>a3f9c2b1d4e7</span>
            </code>
          </pre>
        </div>
      </header>

      <section className={`container ${styles.features}`}>
        {FEATURES.map((f) => (
          <div key={f.title} className={`panel ${styles.feature}`}>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </div>
        ))}
      </section>

      <footer className={`container ${styles.footer}`}>
        <span>Built because monitoring shouldn&apos;t cost $29/month.</span>
        <Link href="/register" className="btn btn-primary btn-sm">
          Create your first monitor
        </Link>
      </footer>
    </div>
  );
}
