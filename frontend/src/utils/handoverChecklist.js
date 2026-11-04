// Konstanta & helper checklist serah terima. Nilai (value) HARUS sama dengan
// aturan validasi di backend (App\Http\Requests\HandoverRentalRequest).

export const FUEL_LEVELS = [
  { value: 'empty', label: 'Kosong' },
  { value: 'quarter', label: '1/4' },
  { value: 'half', label: '1/2' },
  { value: 'three_quarter', label: '3/4' },
  { value: 'full', label: 'Penuh' },
]

export const BODY_CONDITIONS = [
  { value: 'baik', label: 'Baik' },
  { value: 'lecet', label: 'Lecet' },
  { value: 'rusak', label: 'Rusak' },
]

export function labelOf(options, value) {
  return options.find((o) => o.value === value)?.label ?? '-'
}

// BBM dan kondisi bodi sengaja dikosongkan agar admin memilih secara sadar,
// bukan terisi default yang bisa terlewat saat serah terima.
export function createEmptyChecklist() {
  return {
    fuel_level: '',
    body_condition: '',
    accessories_complete: false,
    documents_complete: false,
    notes: '',
  }
}

export function createInitialState(items = []) {
  return Object.fromEntries(items.map((item) => [item.id, createEmptyChecklist()]))
}

// Mengembalikan { [rental_item_id]: pesan error } (objek kosong = valid).
export function validateChecklists(items = [], state = {}) {
  const errors = {}

  items.forEach((item) => {
    const c = state[item.id]

    if (!c) {
      errors[item.id] = 'Checklist unit ini belum diisi.'
    } else if (!c.fuel_level) {
      errors[item.id] = 'Pilih level BBM.'
    } else if (!c.body_condition) {
      errors[item.id] = 'Pilih kondisi bodi.'
    } else if (c.body_condition !== 'baik' && !c.notes.trim()) {
      errors[item.id] = 'Catatan wajib diisi jika kondisi bodi lecet atau rusak.'
    } else if (c.notes.length > 500) {
      errors[item.id] = 'Catatan maksimal 500 karakter.'
    }
  })

  return errors
}

// Bentuk body untuk PUT /admin/rentals/{id}/handover
export function toPayload(items = [], state = {}) {
  return items.map((item) => {
    const c = state[item.id]
    return {
      rental_item_id: item.id,
      checklist: {
        fuel_level: c.fuel_level,
        body_condition: c.body_condition,
        accessories_complete: Boolean(c.accessories_complete),
        documents_complete: Boolean(c.documents_complete),
        notes: c.notes.trim() || null,
      },
    }
  })
}
