"use client";

import { useState } from "react";
import styles from "./CopyField.module.css";

export default function CopyField({ value, label }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API blocked (e.g. insecure context) — select fallback.
      setCopied(false);
    }
  }

  return (
    <div className={styles.wrap}>
      {label && <span className="label">{label}</span>}
      <div className={styles.row}>
        <code className={styles.value}>{value}</code>
        <button type="button" className="btn btn-sm" onClick={copy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
