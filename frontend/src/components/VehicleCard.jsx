import { Link } from 'react-router-dom'
import { rupiah } from '../utils/format'

export default function VehicleCard({ vehicle }) {
  const unavailable = vehicle.status === 'maintenance'

  return (
    <Link
      to={`/vehicles/${vehicle.id}`}
      className="block overflow-hidden rounded-lg border border-stone-200 bg-white hover:border-teal-700"
    >
      {vehicle.image_url ? (
        <img src={vehicle.image_url} alt={vehicle.name} className="h-40 w-full object-cover" />
      ) : (
        <div className="flex h-40 items-center justify-center bg-stone-200 text-3xl font-bold text-stone-500">
          {vehicle.name.charAt(0)}
        </div>
      )}
      <div className="p-4">
        <p className="text-sm text-stone-500">{vehicle.category?.name ?? 'Tanpa kategori'}</p>
        <h2 className="font-semibold">{vehicle.name}</h2>
        <p className="mt-2 font-semibold text-teal-800">{rupiah(vehicle.daily_rate)} / hari</p>
        {unavailable && <p className="mt-1 text-sm text-red-700">Sedang dalam perawatan</p>}
      </div>
    </Link>
  )
}
