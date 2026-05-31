"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CopyField from "./CopyField";
import styles from "./NewMonitorForm.module.css";

const PRESETS = [
  { label: "Hourly", hours: 1 },
  { label: "Every 6h", hours: 6 },
  { label: "Daily", hours: 24 },
  { label: "Weekly", hours: 168 },
];

export default function NewMonitorForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [intervalHours, setIntervalHours] = useState(24);
  const [graceMins, setGraceMins] = useState(10);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, intervalHours, graceMins }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create monitor.");
        return;
      }
      setCreated(data);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    const { monitor, pingUrl } = created;
    return (
      <div className={`panel ${styles.success}`}>
        <span className="eyebrow">Monitor created</span>
        <h2 className={styles.successTitle}>{monitor.name} is live</h2>
        <p className="muted">
          Add this URL to the end of your job. Call it on success — we start watching
          from the first ping.
        </p>

        <CopyField label="Ping URL" value={pingUrl} />

        <div className={styles.snippets}>
          <Snippet title="Crontab (bash)" code={`0 2 * * * /scripts/backup.sh && curl -fsS ${pingUrl}`} />
          <Snippet title="Node.js" code={`await fetch(${JSON.stringify(pingUrl)});`} />
          <Snippet title="Python" code={`requests.get(${JSON.stringify(pingUrl)})`} />
        </div>

        <div className={styles.actions}>
          <Link href={`/monitors/${monitor.id}`} className="btn btn-primary">
            Open monitor
          </Link>
          <Link href="/dashboard" className="btn">
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className={`panel ${styles.form}`} onSubmit={handleSubmit}>
      <div className="field">
        <label className="label" htmlFor="name">
          Monitor name
        </label>
        <input
          id="name"
          className="input"
          placeholder="Nightly database backup"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />
      </div>

      <div className="field">
        <label className="label">Expected schedule</label>
        <div className={styles.presets}>
          {PRESETS.map((p) => (
            <button
              key={p.hours}
              type="button"
              className={`${styles.preset} ${intervalHours === p.hours ? styles.presetActive : ""}`}
              onClick={() => setIntervalHours(p.hours)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className={styles.intervalRow}>
          <span className="hint">Ping at least once every</span>
          <input
            type="number"
            min={1}
            className="input"
            style={{ width: 90 }}
            value={intervalHours}
            onChange={(e) => setIntervalHours(Number(e.target.value))}
            required
          />
          <span className="hint">hours</span>
        </div>
      </div>

      <div className="field">
        <label className="label" htmlFor="grace">
          Grace period
        </label>
        <div className={styles.intervalRow}>
          <input
            id="grace"
            type="number"
            min={0}
            className="input"
            style={{ width: 90 }}
            value={graceMins}
            onChange={(e) => setGraceMins(Number(e.target.value))}
            required
          />
          <span className="hint">minutes late before we alert you</span>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      <div className={styles.actions}>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Creating…" : "Create monitor"}
        </button>
        <Link href="/dashboard" className="btn btn-ghost">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Snippet({ title, code }) {
  return (
    <div className={styles.snippet}>
      <span className={styles.snippetTitle}>{title}</span>
      <pre className={styles.code}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
