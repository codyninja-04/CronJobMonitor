import { formatDistanceToNowStrict, format } from "date-fns";

export function relativeTime(date) {
  if (!date) return "never";
  return formatDistanceToNowStrict(new Date(date), { addSuffix: true });
}

export function absoluteTime(date) {
  if (!date) return "—";
  return format(new Date(date), "MMM d, yyyy HH:mm:ss 'UTC'xxx");
}

export function shortTime(date) {
  if (!date) return "—";
  return format(new Date(date), "MMM d, HH:mm");
}

export function humanInterval(hours) {
  if (hours % 24 === 0) {
    const days = hours / 24;
    return days === 1 ? "every 24 hours" : `every ${days} days`;
  }
  if (hours === 1) return "every hour";
  return `every ${hours} hours`;
}

export function formatDuration(ms) {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
