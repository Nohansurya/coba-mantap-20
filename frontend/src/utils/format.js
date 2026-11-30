const WITA_TIMEZONE = "Asia/Makassar";

export function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

/**
 * Mengurai string tanggal/waktu ke objek Date dengan standar WITA (UTC+8)
 * apabila string belum menyertakan offset zona waktu.
 */
export function parseAppDateTime(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const raw = String(value).trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00+08:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // Jika sudah punya offset Z atau +-HH:MM, parse langsung
  if (/[zZ]$|[+-]\d{2}:?\d{2}$/.test(raw)) {
    const d = new Date(raw.replace(" ", "T"));
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const normalized = raw.includes("T") ? raw : raw.replace(" ", "T");
  const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)
    ? `${normalized}:00`
    : normalized;
  const d = new Date(`${withSeconds}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Mengembalikan tanggal, jam, dan Date saat ini menurut WITA (Asia/Makassar).
 */
export function nowWitaParts() {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: WITA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: WITA_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);

  return { date, time, timestamp: now.getTime() };
}

/**
 * Memformat nilai datetime ke tampilan lokal WITA yang ringkas,
 * misal: "05 Des 2026, 09:00 WITA".
 */
export function formatDateTime(value) {
  const d = parseAppDateTime(value);
  if (!d) return value || "-";

  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: WITA_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);

  return `${formatted.replace(".", ":")} WITA`;
}

/**
 * Mengembalikan sisa waktu menuju timestamp target (untuk countdown 24 jam unit inspeksi).
 */
export function formatRemainingHours(targetValue) {
  const target = parseAppDateTime(targetValue);
  if (!target) return null;

  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return "Segera otomatis aktif";

  const totalMinutes = Math.ceil(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) return `${minutes} menit lagi`;
  if (minutes === 0) return `${hours} jam lagi`;
  return `${hours} jam ${minutes} mnt lagi`;
}

export function isWithinOperatingHours(timeStr) {
  if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) return false;
  const [h, m] = timeStr.slice(0, 5).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
  const totalMinutes = h * 60 + m;
  return totalMinutes >= 7 * 60 && totalMinutes <= 21 * 60;
}
