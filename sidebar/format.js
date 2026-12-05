// Pure helpers (no browser API), so they can be tested with Node.

export function basename(path) {
  return path.split(/[\\/]/).pop();
}

// Absolute local path (Windows or POSIX) to a file:/// URL.
export function fileUrl(path) {
  const parts = path.replace(/\\/g, "/").split("/");
  const encoded = parts.map((p, i) => (i === 0 && /^[A-Za-z]:$/.test(p) ? p : encodeURIComponent(p)));
  const joined = encoded.join("/");
  return "file://" + (joined.startsWith("/") ? "" : "/") + joined;
}

// Host shown in the status line, like Firefox: no "www.", nothing for data:/blob:.
export function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const UNITS = ["bytes", "KB", "MB", "GB", "TB"];

// Returns [value, unit] in base 1024, like Firefox's DownloadUtils.
function scale(bytes) {
  let i = 0;
  while (bytes >= 1024 && i < UNITS.length - 1) {
    bytes /= 1024;
    i++;
  }
  const digits = i === 0 || bytes >= 100 ? 0 : 1;
  return [bytes.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits }), UNITS[i]];
}

export function formatBytes(bytes) {
  return scale(bytes).join(" ");
}

// "1.2 of 1.9 GB", "300 KB of 1.9 GB", or "1.2 GB" when the total is unknown.
export function formatTransfer(received, total) {
  if (!(total > 0)) return formatBytes(received);
  const [r, ru] = scale(received);
  const [t, tu] = scale(total);
  return ru === tu ? `${r} of ${t} ${tu}` : `${r} ${ru} of ${t} ${tu}`;
}

export function formatTimeLeft(seconds) {
  if (!isFinite(seconds) || seconds < 0) return "";
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))} sec left`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min left`;
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return m ? `${h} h ${m} min left` : `${h} h left`;
}

// Completion date like the downloads panel: time today, "Yesterday", weekday this week, else the date.
export function formatWhen(date, now = new Date()) {
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const days = Math.round((day(now) - day(date)) / 86400000);
  if (days <= 0) return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7) return date.toLocaleDateString(undefined, { weekday: "long" });
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

// First http(s) URL of a drop (text/uri-list may hold comments and several lines).
export function droppedUrl(text) {
  for (const line of (text || "").split(/\r?\n/)) {
    const s = line.trim();
    if (/^https?:\/\//i.test(s)) return s;
  }
  return null;
}
