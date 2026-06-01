import Link from "next/link";

export const metadata = { title: "Not found · Cron Job Monitor" };

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        textAlign: "center",
        padding: "0 24px",
      }}
    >
      <span className="eyebrow">404</span>
      <h1 style={{ fontSize: 28 }}>This page wandered off</h1>
      <p className="muted" style={{ maxWidth: 380, margin: 0 }}>
        The monitor or page you&apos;re looking for doesn&apos;t exist, or you don&apos;t
        have access to it.
      </p>
      <Link href="/dashboard" className="btn btn-primary">
        Back to dashboard
      </Link>
    </div>
  );
}
