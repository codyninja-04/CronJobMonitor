import nodemailer from "nodemailer";
import { absoluteTime, relativeTime } from "@/lib/format";

// ─── Transport (email) ─────────────────────────────────────────────────────
// Created lazily and memoized so a missing SMTP config never crashes the app.
let cachedTransport = null;

function getMailTransport() {
  if (cachedTransport) return cachedTransport;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  cachedTransport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return cachedTransport;
}

// ─── Message builder ──────────────────────────────────────────────────────
function buildAlertMessage(monitor, baseUrl) {
  const dashboardUrl = `${baseUrl}/monitors/${monitor.id}`;
  const text = [
    `🚨 Alert: "${monitor.name}" missed its ping`,
    `Status: ${monitor.status.toUpperCase()}`,
    `Last successful ping: ${monitor.lastPingAt ? relativeTime(monitor.lastPingAt) : "never"}`,
    `Last ping time: ${absoluteTime(monitor.lastPingAt)}`,
    `Dashboard: ${dashboardUrl}`,
  ].join("\n");
  return { text, dashboardUrl };
}

// ─── Channel senders ──────────────────────────────────────────────────────
async function sendSlack(target, monitor, baseUrl) {
  const webhook = target || process.env.SLACK_WEBHOOK_URL;
  if (!webhook) return { ok: false, reason: "no_webhook" };

  const { text, dashboardUrl } = buildAlertMessage(monitor, baseUrl);
  const res = await fetch(webhook, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      blocks: [
        {
          type: "header",
          text: { type: "plain_text", text: `🚨 ${monitor.name} missed its ping` },
        },
        {
          type: "section",
          fields: [
            { type: "mrkdwn", text: `*Status:*\n${monitor.status}` },
            {
              type: "mrkdwn",
              text: `*Last ping:*\n${monitor.lastPingAt ? relativeTime(monitor.lastPingAt) : "never"}`,
            },
          ],
        },
        {
          type: "actions",
          elements: [
            {
              type: "button",
              text: { type: "plain_text", text: "Open dashboard" },
              url: dashboardUrl,
            },
          ],
        },
      ],
    }),
  });
  return { ok: res.ok, reason: res.ok ? null : `slack_${res.status}` };
}

async function sendEmail(target, monitor, baseUrl) {
  const transport = getMailTransport();
  if (!transport) return { ok: false, reason: "no_smtp" };
  if (!target) return { ok: false, reason: "no_recipient" };

  const { text } = buildAlertMessage(monitor, baseUrl);
  await transport.sendMail({
    from: process.env.ALERT_FROM_EMAIL || process.env.SMTP_USER,
    to: target,
    subject: `🚨 ${monitor.name} missed its ping`,
    text,
  });
  return { ok: true, reason: null };
}

/**
 * Fire every enabled alert channel attached to a monitor.
 * Failures in one channel never block the others.
 * @returns {Promise<Array<{channel:string, ok:boolean, reason:string|null}>>}
 */
export async function dispatchAlerts(monitor, baseUrl) {
  const channels = monitor.alerts?.filter((a) => a.enabled) ?? [];
  const results = await Promise.allSettled(
    channels.map(async (alert) => {
      const result =
        alert.channel === "slack"
          ? await sendSlack(alert.target, monitor, baseUrl)
          : await sendEmail(alert.target, monitor, baseUrl);
      return { channel: alert.channel, ...result };
    })
  );

  return results.map((r, i) =>
    r.status === "fulfilled"
      ? r.value
      : { channel: channels[i].channel, ok: false, reason: r.reason?.message ?? "error" }
  );
}
