import { useEffect, useState } from 'react'
import { extractErrors } from '../services/api'
import { handoverRental } from '../services/rentalService'
import { invalidateVehiclesCache } from '../services/vehicleService'
import {
  BODY_CONDITIONS,
  FUEL_LEVELS,
  createInitialState,
  toPayload,
  validateChecklists,
} from '../utils/handoverChecklist'

function errorMessage(err) {
  const { message, errors } = extractErrors(err)
  const firstValidation = Object.values(errors).flat()[0]
  return firstValidation || message || 'Terjadi kesalahan saat memproses serah terima.'
}

function OptionGroup({ name, legend, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-semibold text-slate-700">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => (
          <label key={opt.value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              className="peer sr-only"
            />
            <span className="block rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 peer-checked:border-teal-800 peer-checked:bg-teal-50 peer-checked:text-teal-900 peer-focus-visible:outline-2 peer-focus-visible:outline-teal-800">
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * Modal serah terima armada dengan checklist per unit.
 * Dirender hanya saat ada pesanan yang dipilih (gunakan key={rental.id} agar form
 * ter-reset untuk pesanan lain):
 *   {target && <HandoverModal key={target.id} rental={target} onClose={...} onSuccess={...} />}
 */
export default function HandoverModal({ rental, onClose, onSuccess }) {
  const items = rental.items ?? []

  const [checklists, setChecklists] = useState(() => createInitialState(items))
  const [identityVerified, setIdentityVerified] = useState(false)
  const [keysDelivered, setKeysDelivered] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Tutup dengan tombol Escape (kecuali saat sedang menyimpan)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmitting) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isSubmitting, onClose])

  const update = (itemId, patch) => {
    setChecklists((prev) => ({ ...prev, [itemId]: { ...prev[itemId], ...patch } }))
    setErrors((prev) => {
      if (!prev[itemId]) return prev
      const next = { ...prev }
      delete next[itemId]
      return next
    })
  }

  const notApproved = rental.status !== 'approved'
  const canSubmit = !notApproved && identityVerified && keysDelivered && !isSubmitting

  const handleSubmit = async (e) => {
    e.preventDefault()

    const found = validateChecklists(items, checklists)
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setIsSubmitting(true)
    setServerError('')

    try {
      const response = await handoverRental(rental.id, toPayload(items, checklists))
      // Status kendaraan berubah menjadi 'rented': buang cache katalog di browser
      invalidateVehiclesCache()
      if (onSuccess) onSuccess(response)
      onClose()
    } catch (err) {
      setServerError(errorMessage(err))
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="handover-title"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h3 id="handover-title" className="text-base font-bold text-slate-900">
              Serah Terima Armada
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Invoice #{rental.booking_code}
              {rental.user?.name ? ` • ${rental.user.name}` : ''}
              {` • ${items.length} unit`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup"
            className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-sm">
            {notApproved && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Pesanan ini berstatus <strong>{rental.status}</strong>. Serah terima hanya bisa untuk pesanan
                berstatus <strong>approved</strong> (DP sudah diverifikasi).
              </div>
            )}

            {serverError && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                {serverError}
              </div>
            )}

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={identityVerified}
                onChange={(e) => setIdentityVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-800 focus:ring-teal-800"
              />
              <span>
                <strong>Verifikasi identitas:</strong> KTP asli dan SIM yang sah dari penyewa
                {rental.user?.name ? ` (${rental.user.name})` : ''} sudah diperiksa dan sesuai.
              </span>
            </label>

            {items.map((item, index) => {
              const c = checklists[item.id]
              const vehicle = item.vehicle ?? {}

              return (
                <section
                  key={item.id}
                  className={`rounded-xl border p-4 ${errors[item.id] ? 'border-red-300' : 'border-slate-200'}`}
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Unit {index + 1} • Inspeksi kondisi fisik
                  </p>
                  <h4 className="text-sm font-bold text-slate-900">{vehicle.name ?? `Item #${item.id}`}</h4>
                  <p className="mb-4 mt-0.5 text-xs text-slate-500">
                    {vehicle.license_plate && <span className="font-mono text-slate-700">{vehicle.license_plate}</span>}
                    {item.start_date && item.end_date && ` • ${item.start_date} s/d ${item.end_date}`}
                  </p>

                  <div className="space-y-4">
                    <OptionGroup
                      name={`fuel-${item.id}`}
                      legend="Level BBM"
                      options={FUEL_LEVELS}
                      value={c.fuel_level}
                      onChange={(v) => update(item.id, { fuel_level: v })}
                    />
                    <OptionGroup
                      name={`body-${item.id}`}
                      legend="Kondisi bodi"
                      options={BODY_CONDITIONS}
                      value={c.body_condition}
                      onChange={(v) => update(item.id, { body_condition: v })}
                    />

                    <div className="flex flex-wrap gap-x-6 gap-y-2">
                      <label className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={c.accessories_complete}
                          onChange={(e) => update(item.id, { accessories_complete: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-teal-800 focus:ring-teal-800"
                        />
                        Aksesori lengkap (helm, dongkrak, dll.)
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={c.documents_complete}
                          onChange={(e) => update(item.id, { documents_complete: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 text-teal-800 focus:ring-teal-800"
                        />
                        STNK asli ada di kendaraan
                      </label>
                    </div>

                    <div>
                      <label htmlFor={`notes-${item.id}`} className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Catatan
                        {c.body_condition && c.body_condition !== 'baik' && (
                          <span className="ml-1 font-normal text-red-600">(wajib diisi)</span>
                        )}
                      </label>
                      <textarea
                        id={`notes-${item.id}`}
                        rows={2}
                        maxLength={500}
                        value={c.notes}
                        onChange={(e) => update(item.id, { notes: e.target.value })}
                        placeholder="Mis. lecet kecil di bemper depan kanan, helm 2 buah"
                        className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-2 focus:outline-teal-800"
                      />
                    </div>

                    {errors[item.id] && (
                      <p role="alert" className="text-xs font-medium text-red-600">
                        {errors[item.id]}
                      </p>
                    )}
                  </div>
                </section>
              )
            })}

            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={keysDelivered}
                onChange={(e) => setKeysDelivered(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-800 focus:ring-teal-800"
              />
              <span>
                <strong>Serah terima kunci:</strong> kunci kontak fisik sudah diserahkan kepada penyewa.
              </span>
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
            <p className="text-[11px] text-slate-500">
              Status pesanan menjadi <strong>active</strong> dan unit menjadi <strong>rented</strong>.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="rounded-xl bg-teal-800 px-5 py-2 text-xs font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Menyimpan...' : 'Konfirmasi Serah Terima'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
