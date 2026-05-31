"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MonitorControls({ monitorId, paused }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function togglePause() {
    setBusy(true);
    await fetch(`/api/monitors/${monitorId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paused: !paused }),
    });
    setBusy(false);
    router.refresh();
  }

  async function remove() {
    if (!confirm("Delete this monitor and all its ping history? This cannot be undone."))
      return;
    setBusy(true);
    const res = await fetch(`/api/monitors/${monitorId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", gap: 10 }}>
      <button className="btn btn-sm" onClick={togglePause} disabled={busy}>
        {paused ? "Resume" : "Pause"}
      </button>
      <button className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>
        Delete
      </button>
    </div>
  );
}
