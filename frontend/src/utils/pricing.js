// Hanya untuk ESTIMASI di layar. Harga final selalu dihitung server saat checkout.

export function countDays(start, end) {
  if (!start || !end) return 0
  const diff = (new Date(end) - new Date(start)) / 86400000
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff) : 0
}

export function pricePerDay(vehicle, addonCodes, addons) {
  const addonTotal = addonCodes.reduce(
    (sum, code) => sum + Number(addons.find((a) => a.code === code)?.price_per_day ?? 0),
    0,
  )
  return Number(vehicle.daily_rate) + addonTotal
}

export function estimateItem(item, addons) {
  return countDays(item.start_date, item.end_date) * pricePerDay(item.vehicle, item.addons, addons)
}
