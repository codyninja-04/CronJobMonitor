import { STATUS_META } from "@/lib/status";
import styles from "./StatusBadge.module.css";

export default function StatusBadge({ status, size = "md" }) {
  const meta = STATUS_META[status] ?? STATUS_META.waiting;
  return (
    <span
      className={`${styles.badge} ${styles[meta.tone]} ${size === "sm" ? styles.sm : ""}`}
      title={meta.description}
    >
      <span className={styles.dot} />
      {meta.label}
    </span>
  );
}
