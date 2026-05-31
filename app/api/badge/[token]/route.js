import prisma from "@/lib/db";
import { computeStatus, STATUS_META } from "@/lib/status";
import { uptimeSegments } from "@/lib/metrics";

export const dynamic = "force-dynamic";

// Public, token-keyed SVG badge for embedding in a README or status page:
//   ![uptime](https://your-app/api/badge/<token>)
//
// Two modes via ?style=:
//   uptime (default) → "uptime | 99%", colored by the percentage
//   status           → "status | healthy", colored by the live status tone
//
// Optional: ?label=Backups to override the left label, ?days=30 for the window.

const TONE_COLOR = {
  ok: "#3ad07f",
  warn: "#f4c452",
  bad: "#f06363",
  idle: "#9a9aa2",
};

// Approximate text width at 11px Verdana — good enough for badge layout, the
// same heuristic shields-style badges use without server-side font metrics.
function textWidth(str) {
  return Math.ceil(str.length * 6.5);
}

function escapeXml(str) {
  return String(str).replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[c])
  );
}

function badgeSvg(label, message, color) {
  const padX = 7;
  const labelW = textWidth(label) + padX * 2;
  const msgW = textWidth(message) + padX * 2;
  const totalW = labelW + msgW;
  const h = 20;
  // Text anchored at the centre of each half; ×10 because text is rendered at
  // 0.1 scale (a crisp-rendering trick from shields.io).
  const labelX = (labelW / 2) * 10;
  const msgX = (labelW + msgW / 2) * 10;
  const aria = `${label}: ${message}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${h}" role="img" aria-label="${escapeXml(
    aria
  )}">
  <title>${escapeXml(aria)}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r"><rect width="${totalW}" height="${h}" rx="3" fill="#fff"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${labelW}" height="${h}" fill="#2a2a2e"/>
    <rect x="${labelW}" width="${msgW}" height="${h}" fill="${color}"/>
    <rect width="${totalW}" height="${h}" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="110" font-weight="500">
    <text x="${labelX}" y="150" fill="#000" fill-opacity=".3" transform="scale(.1)" textLength="${
    textWidth(label) * 10
  }">${escapeXml(label)}</text>
    <text x="${labelX}" y="140" transform="scale(.1)" textLength="${textWidth(label) * 10}">${escapeXml(
    label
  )}</text>
    <text x="${msgX}" y="150" fill="#000" fill-opacity=".3" transform="scale(.1)" textLength="${
    textWidth(message) * 10
  }">${escapeXml(message)}</text>
    <text x="${msgX}" y="140" transform="scale(.1)" textLength="${textWidth(message) * 10}">${escapeXml(
    message
  )}</text>
  </g>
</svg>`;
}

function svgResponse(svg, { status = 200 } = {}) {
  return new Response(svg, {
    status,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      // Cache at the CDN for 5 min but let it serve stale while revalidating.
      "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600",
    },
  });
}

function uptimeColor(pct) {
  if (pct >= 99) return TONE_COLOR.ok;
  if (pct >= 95) return TONE_COLOR.warn;
  return TONE_COLOR.bad;
}

export async function GET(request, { params }) {
  const { token } = params;
  const url = new URL(request.url);
  const style = url.searchParams.get("style") === "status" ? "status" : "uptime";
  const days = Math.min(365, Math.max(1, Number(url.searchParams.get("days")) || 90));
  const customLabel = url.searchParams.get("label");

  try {
    const monitor = await prisma.monitor.findUnique({
      where: { token },
      include: { pings: { orderBy: { receivedAt: "desc" }, take: days } },
    });

    if (!monitor) {
      // Always return 200 with an SVG so the <img> still renders something.
      return svgResponse(badgeSvg(customLabel || "cron monitor", "not found", TONE_COLOR.idle));
    }

    if (style === "status") {
      const status = computeStatus(monitor);
      const meta = STATUS_META[status];
      return svgResponse(
        badgeSvg(customLabel || "status", meta.label.toLowerCase(), TONE_COLOR[meta.tone])
      );
    }

    const { uptime } = uptimeSegments(monitor.pings, monitor.createdAt, days);
    const message = uptime == null ? "no data" : `${uptime}%`;
    const color = uptime == null ? TONE_COLOR.idle : uptimeColor(uptime);
    return svgResponse(badgeSvg(customLabel || "uptime", message, color));
  } catch (err) {
    console.error("[badge] failed to render:", err);
    return svgResponse(badgeSvg(customLabel || "uptime", "unavailable", TONE_COLOR.idle));
  }
}
