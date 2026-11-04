import { BODY_CONDITIONS, FUEL_LEVELS, labelOf } from '../utils/handoverChecklist'

// Tampilan baca-saja checklist serah terima untuk satu rental item.
// Render null jika unit belum punya checklist (belum diserahterimakan / data lama).
export default function HandoverChecklistSummary({ item }) {
  const c = item?.handover_checklist
  if (!c) return null

  const handedOverAt = item.handed_over_at
    ? new Date(item.handed_over_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
    : null

  const rows = [
    ['Level BBM', labelOf(FUEL_LEVELS, c.fuel_level)],
    ['Kondisi bodi', labelOf(BODY_CONDITIONS, c.body_condition)],
    ['Aksesori', c.accessories_complete ? 'Lengkap' : 'Tidak lengkap'],
    ['STNK', c.documents_complete ? 'Ada' : 'Tidak ada'],
  ]

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-[11px]">
      {handedOverAt && <p className="mb-2 font-semibold text-slate-700">Diserahkan {handedOverAt}</p>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-slate-500">{label}</dt>
            <dd className="font-medium text-slate-800">{value}</dd>
          </div>
        ))}
      </dl>
      {c.notes && <p className="mt-2 border-t border-slate-200 pt-2 text-slate-600">{c.notes}</p>}
    </div>
  )
}
