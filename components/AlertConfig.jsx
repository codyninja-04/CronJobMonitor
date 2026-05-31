"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./AlertConfig.module.css";

export default function AlertConfig({ monitorId, alerts: initialAlerts }) {
  const router = useRouter();
  const [alerts, setAlerts] = useState(initialAlerts ?? []);
  const [channel, setChannel] = useState("slack");
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function addAlert(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monitorId, channel, target: target.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add alert.");
        return;
      }
      setAlerts((prev) => [...prev, data.alert]);
      setTarget("");
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function removeAlert(id) {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  const placeholder =
    channel === "slack"
      ? "https://hooks.slack.com/services/…"
      : "alerts@yourteam.com";

  return (
    <div className={styles.wrap}>
      {alerts.length > 0 ? (
        <ul className={styles.list}>
          {alerts.map((a) => (
            <li key={a.id} className={styles.item}>
              <span className={`${styles.tag} ${styles[a.channel]}`}>{a.channel}</span>
              <span className={styles.target} title={a.target}>
                {a.target}
              </span>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => removeAlert(a.id)}
                aria-label="Remove alert channel"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="faint" style={{ margin: 0 }}>
          No alert channels yet. Add one so you hear about a missed ping.
        </p>
      )}

      <form className={styles.form} onSubmit={addAlert}>
        <select
          className="select"
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          style={{ maxWidth: 120 }}
        >
          <option value="slack">Slack</option>
          <option value="email">Email</option>
        </select>
        <input
          className="input"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder={placeholder}
          required
        />
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Adding…" : "Add"}
        </button>
      </form>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
