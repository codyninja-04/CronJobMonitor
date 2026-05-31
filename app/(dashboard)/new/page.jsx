import NewMonitorForm from "@/components/NewMonitorForm";

export const metadata = { title: "New monitor · Cron Job Monitor" };

export default function NewMonitorPage() {
  return (
    <div style={{ maxWidth: 620, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <span className="eyebrow">Create</span>
        <h1 style={{ fontSize: 28, marginTop: 6 }}>New monitor</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Tell us how often your job runs. We&apos;ll generate a ping URL and alert you
          when a heartbeat goes missing.
        </p>
      </div>
      <NewMonitorForm />
    </div>
  );
}
