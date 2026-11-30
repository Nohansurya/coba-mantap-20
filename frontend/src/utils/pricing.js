import { formatDateTime, parseAppDateTime } from "./format";

// Hanya untuk ESTIMASI di layar. Harga final selalu dihitung server saat checkout.

export function countHours(start, end) {
  const s = parseAppDateTime(start);
  const e = parseAppDateTime(end);
  if (!s || !e) return 0;

  const diffHours = (e.getTime() - s.getTime()) / 3600000;
  return Number.isFinite(diffHours) && diffHours > 0 ? diffHours : 0;
}

export function countDays(start, end) {
  const hours = countHours(start, end);
  if (hours <= 0) return 0;
  return Math.max(1, Math.ceil(hours / 24));
}

export function getEffectiveEndDate(start, end, totalDaysOverride = null) {
  const s = parseAppDateTime(start);
  const e = parseAppDateTime(end);
  if (!s || !e) return null;

  const days = totalDaysOverride ?? countDays(start, end);
  const paidUntil = new Date(s.getTime() + days * 24 * 3600000);
  return e.getTime() > paidUntil.getTime() ? e : paidUntil;
}

export function getBlockedUntilDate(start, end, totalDaysOverride = null) {
  const effectiveEnd = getEffectiveEndDate(start, end, totalDaysOverride);
  if (!effectiveEnd) return null;
  return new Date(effectiveEnd.getTime() + 24 * 3600000);
}

/**
 * Menghasilkan info/peringatan pembulatan durasi sewa (< 24 jam atau > 24 jam ganjil).
 */
export function getDurationNotice(start, end) {
  const rawHours = countHours(start, end);
  if (rawHours <= 0) return null;

  const hours = Math.round(rawHours * 10) / 10;
  const days = Math.max(1, Math.ceil(rawHours / 24));
  const effectiveEnd = getEffectiveEndDate(start, end, days);
  const effectiveEndLabel = effectiveEnd ? formatDateTime(effectiveEnd) : "-";

  if (rawHours < 24) {
    return {
      type: "under_24h",
      hours,
      days,
      effectiveEndLabel,
      message: `Durasi sewa ${hours} jam (< 24 jam) tetap dibulatkan menjadi tarif 1 hari (24 jam). Tidak dikenakan denda selama pengembalian tidak melewati 24 jam dari waktu ambil (maks. ${effectiveEndLabel}, toleransi 15 menit).`,
    };
  }

  const isExactMultiple = Math.abs(rawHours - days * 24) < 0.001;
  if (!isExactMultiple) {
    return {
      type: "odd_over_24h",
      hours,
      days,
      effectiveEndLabel,
      message: `Durasi pilihan ${hours} jam bukan kelipatan 24 jam, sehingga sistem membulatkannya ke tarif ${days} hari penuh (${days * 24} jam). Batas akhir bebas denda mengikuti masa yang dibayar hingga ${effectiveEndLabel} (toleransi 15 menit).`,
    };
  }

  return null;
}

export function pricePerDay(vehicle, addonCodes, addons) {
  const addonTotal = addonCodes.reduce(
    (sum, code) => sum + Number(addons.find((a) => a.code === code)?.price_per_day ?? 0),
    0
  );
  return Number(vehicle.daily_rate) + addonTotal;
}

export function estimateItem(item, addons) {
  const days = item.total_days ? Number(item.total_days) : countDays(item.start_date, item.end_date);
  return days * pricePerDay(item.vehicle, item.addons, addons);
}
