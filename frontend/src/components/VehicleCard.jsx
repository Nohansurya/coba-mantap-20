import { Link } from "react-router-dom";
import { rupiah } from "../utils/format";
import { IconCar, IconStar, IconArrowRight } from "./Icons";

export default function VehicleCard({ vehicle }) {
  const isMaintenance = vehicle.status === "maintenance";
  const isRented = vehicle.status === "rented";
  const isInspection = vehicle.status === "inspection";

  const statusBadge = () => {
    if (isMaintenance) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 dark:bg-rose-950/60 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Perawatan
        </span>
      );
    }
    if (isRented) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/60 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Sedang Disewa
        </span>
      );
    }
    if (isInspection) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/40">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          Persiapan / Inspeksi
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Tersedia
      </span>
    );
  };

  return (
    <div
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/10 text-[#1E293B] dark:text-[#F1F5F9]"
    >
      {/* Gambar Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        {vehicle.image_url ? (
          <img
            src={vehicle.image_url}
            alt={vehicle.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400">
            <IconCar className="w-10 h-10 stroke-1" />
            <span className="mt-1 text-xs font-medium text-slate-400">Foto Unit Belum Tersedia</span>
          </div>
        )}

        {/* Status Badge Float */}
        <div className="absolute top-3 left-3">{statusBadge()}</div>

        {/* Plat Nomor Float */}
        <div className="absolute top-3 right-3 rounded-md bg-slate-900/80 px-2 py-0.5 text-[11px] font-mono font-medium text-white backdrop-blur-sm border border-white/10">
          {vehicle.license_plate}
        </div>
      </div>

      {/* Konten Card */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded border border-blue-200/60 dark:border-blue-800/40">
            {vehicle.category?.name ?? "Umum"}
          </span>

          {/* Rating */}
          <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <IconStar className="w-3.5 h-3.5 text-amber-400" filled={true} />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {vehicle.average_rating != null
                ? Number(vehicle.average_rating).toFixed(1)
                : "Baru"}
            </span>
            {vehicle.reviews_count > 0 && (
              <span className="text-slate-400">({vehicle.reviews_count})</span>
            )}
          </div>
        </div>

        <h3 className="mt-2 text-base font-bold text-[#1E293B] dark:text-[#F1F5F9] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
          <Link
            to={`/vehicles/${vehicle.id}`}
            state={{ initialVehicle: vehicle }}
          >
            {vehicle.name}
          </Link>
        </h3>

        <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 dark:border-white/10 pt-4">
          <div>
            <span className="text-xs text-slate-400 block">Tarif Sewa</span>
            <span className="text-base sm:text-lg font-black text-blue-600 dark:text-blue-400">
              {rupiah(vehicle.daily_rate)}
            </span>
            <span className="text-xs text-slate-400 font-normal"> / hari</span>
          </div>

          <Link
            to={`/vehicles/${vehicle.id}`}
            state={{ initialVehicle: vehicle }}
            className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition group-hover:shadow-blue-500/30"
          >
            <span>Sewa Unit</span>
            <IconArrowRight className="ml-1.5 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}