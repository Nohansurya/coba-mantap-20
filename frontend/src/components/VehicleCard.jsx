import { Link } from "react-router-dom";
import { rupiah } from "../utils/format";

export default function VehicleCard({ vehicle }) {
  const isMaintenance = vehicle.status === "maintenance";
  const isRented = vehicle.status === "rented";

  const statusBadge = () => {
    if (isMaintenance) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
          Perawatan
        </span>
      );
    }
    if (isRented) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
          Sedang Disewa
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
        Tersedia
      </span>
    );
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-teal-600/40 hover:shadow-lg hover:shadow-slate-900/5">
      {/* Gambar Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {vehicle.image_url ? (
          <img
            src={vehicle.image_url}
            alt={vehicle.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
            <span className="text-4xl">🚘</span>
            <span className="mt-1 text-xs font-medium text-slate-400">Foto Unit Belum Tersedia</span>
          </div>
        )}

        {/* Status Badge Float */}
        <div className="absolute top-3 left-3">{statusBadge()}</div>

        {/* Plat Nomor Float */}
        <div className="absolute top-3 right-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-mono font-medium text-white backdrop-blur-sm">
          {vehicle.license_plate}
        </div>
      </div>

      {/* Konten Card */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded">
            {vehicle.category?.name ?? "Umum"}
          </span>

          {/* Rating */}
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <span className="text-amber-400">★</span>
            <span className="font-semibold text-slate-700">
              {vehicle.average_rating != null
                ? Number(vehicle.average_rating).toFixed(1)
                : "Baru"}
            </span>
            {vehicle.reviews_count > 0 && (
              <span className="text-slate-400">({vehicle.reviews_count})</span>
            )}
          </div>
        </div>

        <h3 className="mt-2 text-lg font-bold text-slate-900 group-hover:text-teal-800 transition-colors">
          {vehicle.name}
        </h3>

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="text-xs text-slate-500 block">Tarif Sewa</span>
            <span className="text-lg font-extrabold text-teal-800">
              {rupiah(vehicle.daily_rate)}
            </span>
            <span className="text-xs text-slate-500 font-normal"> / hari</span>
          </div>

          <Link
            to={`/vehicles/${vehicle.id}`}
            className="inline-flex items-center justify-center rounded-xl bg-teal-800 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-900 group-hover:shadow group-hover:shadow-teal-900/20"
          >
            Sewa Unit
            <svg
              className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
              />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
