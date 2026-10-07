// DATA SEMENTARA - hapus file ini (dan matikan USE_DUMMY di vehicleService.js)
// setelah API kendaraan Anggota 1 ter-merge.
export const dummyCategories = [
  { id: 1, name: 'MPV' },
  { id: 2, name: 'SUV' },
  { id: 3, name: 'City Car' },
]

export const dummyVehicles = [
  { id: 1, category_id: 1, name: 'Toyota Avanza', license_plate: 'DK 1234 AA', daily_rate: '350000.00', status: 'available', image_url: null },
  { id: 2, category_id: 1, name: 'Toyota Innova Reborn', license_plate: 'DK 2345 BB', daily_rate: '500000.00', status: 'available', image_url: null },
  { id: 3, category_id: 2, name: 'Honda CR-V', license_plate: 'DK 3456 CC', daily_rate: '750000.00', status: 'available', image_url: null },
  { id: 4, category_id: 2, name: 'Toyota Fortuner', license_plate: 'DK 4567 DD', daily_rate: '850000.00', status: 'maintenance', image_url: null },
  { id: 5, category_id: 3, name: 'Honda Brio', license_plate: 'DK 5678 EE', daily_rate: '275000.00', status: 'available', image_url: null },
  { id: 6, category_id: 3, name: 'Daihatsu Ayla', license_plate: 'DK 6789 FF', daily_rate: '250000.00', status: 'available', image_url: null },
].map((v) => ({
  ...v,
  category: dummyCategories.find((c) => c.id === v.category_id),
}))
