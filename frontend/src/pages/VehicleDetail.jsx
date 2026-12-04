import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import { getAddons } from "../services/addonService";
import {
  getVehicle,
  getVehicleBookedDates,
} from "../services/vehicleService";
import { reviewService } from "../services/reviewService";
import { SITE_CONFIG } from "../config/siteConfig";
import ReviewModal from "../components/ReviewModal";
import {
  formatDateTime,
  formatRemainingHours,
  isWithinOperatingHours,
  nowWitaParts,
  parseAppDateTime,
  rupiah,
} from "../utils/format";
import {
  countDays,
  countHours,
  getBlockedUntilDate,
  getDurationNotice,
  pricePerDay,
} from "../utils/pricing";
import {
  IconCar,
  IconStar,
  IconCalendar,
  IconAlertTriangle,
  IconCheck,
  IconClock,
  IconShield,
  IconGasPump,
  IconSliders,
  IconUsers,
  IconShoppingBag,
} from "../components/Icons";
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconUser,
} from "../components/AdminIcons";

export default function VehicleDetail() {
  const { id } = useParams();

  return <VehicleDetailContent key={id} id={id} />;
}

function VehicleDetailContent({ id }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { addItem } = useCart();

  // Optimistic initial vehicle dari state navigasi kartu katalog
  const initialFromNav = location.state?.initialVehicle;
  const [vehicle, setVehicle] = useState(() => initialFromNav || null);

  const [bookedDates, setBookedDates] = useState([]);
  const [inspectionReadyAt, setInspectionReadyAt] = useState(null);
  const [bookedDatesLoading, setBookedDatesLoading] = useState(true);
  const [bookedDatesError, setBookedDatesError] = useState(null);

  const [addons, setAddons] = useState([]);

  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState({
    start_date: "",
    start_time: "09:00",
    end_date: "",
    end_time: "09:00",
    addons: [],
  });

  const { user } = useAuth();
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewActionMsg, setReviewActionMsg] = useState(null);
  const [isDeletingReviewId, setIsDeletingReviewId] = useState(null);

  const userReview = vehicle?.reviews?.find((r) => user && r.user_id === user.id);

  const handleReviewSuccess = async () => {
    try {
      const updated = await getVehicle(id);
      setVehicle(updated);
      setReviewActionMsg(
        userReview
          ? "Ulasan Anda berhasil diperbarui!"
          : "Terima kasih! Ulasan Anda berhasil diterbitkan."
      );
      setTimeout(() => setReviewActionMsg(null), 4000);
    } catch {
      // ignore
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus ulasan ini?")) return;
    setIsDeletingReviewId(reviewId);
    try {
      await reviewService.deleteReview(reviewId);
      const updated = await getVehicle(id);
      setVehicle(updated);
      setReviewActionMsg("Ulasan berhasil dihapus.");
      setTimeout(() => setReviewActionMsg(null), 4000);
    } catch (err) {
      alert(
        "Gagal menghapus ulasan: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setIsDeletingReviewId(null);
    }
  };

  useEffect(() => {
    if (!vehicle?.id) return;
    try {
      sessionStorage.setItem(
        "last_visited_vehicle",
        JSON.stringify({ id: vehicle.id, name: vehicle.name || "Detail Armada" })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [vehicle?.id, vehicle?.name]);

  useEffect(() => {
    let active = true;

    // 1. Silent / Background fetch detail lengkap kendaraan (rating, ulasan, spesifikasi)
    getVehicle(id)
      .then((data) => {
        if (active) {
          setVehicle(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setVehicle((prev) => {
            if (!prev) {
              setError(
                err.response?.status === 404
                  ? "Kendaraan tidak ditemukan."
                  : "Gagal memuat detail kendaraan. Coba muat ulang halaman."
              );
            }
            return prev;
          });
        }
      });

    // 2. Silent / Background fetch rentang jadwal sewa aktif
    getVehicleBookedDates(id)
      .then((res) => {
        if (active) {
          setBookedDates(Array.isArray(res) ? res : res?.ranges ?? []);
          setInspectionReadyAt(res?.inspectionReadyAt ?? null);
          setBookedDatesError(null);
        }
      })
      .catch(() => {
        if (active) {
          setBookedDates((prev) => {
            if (!prev || prev.length === 0) {
              setBookedDatesError(
                "Jadwal yang sudah dipesan tidak dapat dimuat. Ketersediaan akan diperiksa kembali saat checkout."
              );
            }
            return prev;
          });
        }
      })
      .finally(() => {
        if (active) setBookedDatesLoading(false);
      });

    // 3. Silent fetch addons
    getAddons()
      .then((res) => {
        if (active) setAddons(res.addons);
      })
      .catch(() => {
        if (active) {
          setAddons((prev) => prev || []);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="max-w-2xl mx-auto rounded-2xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-950/30 p-6 text-center text-red-800 dark:text-red-300 space-y-3">
        <p className="font-semibold">{error}</p>
        <Link
          to="/vehicles"
          className="inline-block rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-4 py-2 text-xs font-semibold text-white transition shadow-sm"
        >
          ← Kembali ke Katalog Armada
        </Link>
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-6xl space-y-8 animate-pulse">
        <div className="h-4 w-32 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="aspect-[16/10] w-full rounded-3xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-8 w-2/3 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          </div>
          <div className="lg:col-span-5 h-96 rounded-3xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  const witaNow = nowWitaParts();
  const minAllowedStartMs = witaNow.timestamp + 2 * 3600000;
  const todayCloseObj = parseAppDateTime(`${witaNow.date} 21:00`);
  const isTodayClosed = todayCloseObj ? minAllowedStartMs > todayCloseObj.getTime() : false;
  const tomorrowDate = (() => {
    const base = parseAppDateTime(`${witaNow.date} 00:00`);
    return base
      ? new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Makassar",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date(base.getTime() + 86400000))
      : witaNow.date;
  })();
  const minBookingDate = isTodayClosed ? tomorrowDate : witaNow.date;

  const startDateTimeStr =
    form.start_date && form.start_time ? `${form.start_date} ${form.start_time}` : "";
  const endDateTimeStr =
    form.end_date && form.end_time ? `${form.end_date} ${form.end_time}` : "";

  const startObj = parseAppDateTime(startDateTimeStr);
  const endObj = parseAppDateTime(endDateTimeStr);
  const hours = countHours(startDateTimeStr, endDateTimeStr);
  const days = countDays(startDateTimeStr, endDateTimeStr);
  const durationNotice = getDurationNotice(startDateTimeStr, endDateTimeStr);
  const estimate = days * pricePerDay(vehicle, form.addons, addons);
  const unavailable = vehicle.status === "maintenance";

  const inspectionBlockedUntil = parseAppDateTime(inspectionReadyAt || vehicle.ready_at);
  const blockedByInspection =
    vehicle.status === "inspection" &&
    startObj &&
    inspectionBlockedUntil &&
    startObj.getTime() < inspectionBlockedUntil.getTime();

  const newBlockedUntilObj = getBlockedUntilDate(startDateTimeStr, endDateTimeStr);
  const conflictingDates =
    startObj && endObj && newBlockedUntilObj
      ? bookedDates.filter((range) => {
          const exStart = parseAppDateTime(range.start_date);
          const exBlocked = parseAppDateTime(range.blocked_until || range.end_date);
          return (
            exStart &&
            exBlocked &&
            exStart.getTime() < newBlockedUntilObj.getTime() &&
            exBlocked.getTime() > startObj.getTime()
          );
        })
      : [];

  let liveTimeWarning = null;
  if (form.start_date && form.start_time && !isWithinOperatingHours(form.start_time)) {
    liveTimeWarning = "Jam pengambilan armada hanya melayani pukul 07:00 – 21:00 WITA.";
  } else if (startObj && startObj.getTime() < minAllowedStartMs) {
    liveTimeWarning = "Waktu pengambilan minimal 2 jam dari waktu sekarang (WITA).";
  } else if (form.end_date && form.end_time && !isWithinOperatingHours(form.end_time)) {
    liveTimeWarning = "Jam pengembalian armada hanya melayani pukul 07:00 – 21:00 WITA.";
  } else if (startObj && endObj && endObj.getTime() <= startObj.getTime()) {
    liveTimeWarning = "Waktu selesai sewa harus setelah waktu mulai sewa.";
  }

  const setDate = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormError(null);
  };

  const toggleAddon = (code) =>
    setForm({
      ...form,
      addons: form.addons.includes(code)
        ? form.addons.filter((c) => c !== code)
        : [...form.addons, code],
    });

  const submit = (e) => {
    e.preventDefault();
    if (!startObj || !endObj) {
      setFormError("Harap lengkapi tanggal dan jam mulai serta selesai sewa.");
      return;
    }
    if (liveTimeWarning) {
      setFormError(liveTimeWarning);
      return;
    }
    if (days < 1 || hours <= 0) {
      setFormError("Waktu selesai sewa harus setelah waktu mulai sewa.");
      return;
    }
    if (blockedByInspection) {
      setFormError(
        `Unit masih dalam masa pengecekan pasca-pengembalian hingga ${formatDateTime(inspectionBlockedUntil)}.`
      );
      return;
    }
    if (conflictingDates.length > 0) {
      setFormError("Jadwal bertabrakan dengan pemesanan lain atau masa jeda 24 jam antar-sewa.");
      return;
    }
    addItem({
      vehicle: {
        id: vehicle.id,
        name: vehicle.name,
        daily_rate: vehicle.daily_rate,
        license_plate: vehicle.license_plate,
        image_url: vehicle.image_url,
      },
      start_date: startDateTimeStr,
      end_date: endDateTimeStr,
      addons: form.addons,
    });
    navigate("/cart");
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-slate-800 dark:text-slate-100">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Link to="/vehicles" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
          ← Katalog Armada
        </Link>
        <span>/</span>
        <span className="text-slate-400 dark:text-slate-500 capitalize">{vehicle.category?.name ?? "Armada"}</span>
        <span>/</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200">{vehicle.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Kolom Kiri: Foto, Spesifikasi, Jadwal Terpesan, Ulasan */}
        <div className="lg:col-span-7 space-y-6">
          {/* Foto Besar */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] shadow-sm">
            <div className="relative aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 text-slate-400">
                  <IconCar className="w-16 h-16 text-slate-300 dark:text-slate-600" />
                  <span className="mt-2 text-xs font-medium text-slate-400">
                    Foto Unit Belum Tersedia
                  </span>
                </div>
              )}

              {/* Status Badge */}
              <div className="absolute top-4 left-4">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    vehicle.status === "available"
                      ? "bg-emerald-500 text-white shadow-sm"
                      : vehicle.status === "rented"
                      ? "bg-amber-500 text-white shadow-sm"
                      : vehicle.status === "inspection"
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-rose-500 text-white shadow-sm"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  {vehicle.status === "available"
                    ? "Tersedia"
                    : vehicle.status === "rented"
                    ? "Sedang Disewa"
                    : vehicle.status === "inspection"
                    ? "Persiapan / Inspeksi"
                    : "Perawatan"}
                </span>
              </div>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-md">
                    {vehicle.category?.name ?? "Umum"}
                  </span>
                  <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
                    {vehicle.name}
                  </h1>
                </div>

                <div className="text-left sm:text-right">
                  <span className="text-xs text-slate-400 dark:text-slate-500 block font-medium">Tarif Sewa Harian</span>
                  <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                    {rupiah(vehicle.daily_rate)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400"> / hari</span>
                </div>
              </div>

              {/* Spesifikasi Ringkas */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10">
                  <span className="text-slate-400 dark:text-slate-500 block">Nomor Plat Polisi</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {vehicle.license_plate}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10">
                  <span className="text-slate-400 dark:text-slate-500 block">Ulasan Pelanggan</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1">
                    <IconStar className="w-4 h-4 text-amber-500 fill-amber-500 inline" />
                    <span>
                      {vehicle.average_rating != null
                        ? Number(vehicle.average_rating).toFixed(1)
                        : "Baru"}
                    </span>
                    <span className="text-slate-400 text-xs">
                      ({vehicle.reviews_count ?? 0})
                    </span>
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-100 dark:border-white/10 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 dark:text-slate-500 block">Lokasi Pool</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                    {SITE_CONFIG.location}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Status Masa Inspeksi Pasca-Pengembalian */}
          {vehicle.status === "inspection" && inspectionBlockedUntil && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <IconClock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Unit Dalam Pengecekan Pasca-Pengembalian</span>
              </p>
              <p>
                Unit baru selesai disewa dan dijadwalkan siap disewa kembali pada{" "}
                <strong>{formatDateTime(inspectionBlockedUntil)}</strong> (otomatis aktif dalam{" "}
                {formatRemainingHours(inspectionBlockedUntil)} atau lebih cepat setelah dikonfirmasi admin).
              </p>
            </div>
          )}

          {/* Kalender Jadwal Yang Sudah Dipesan */}
          {bookedDatesLoading && bookedDates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 p-4 text-xs text-slate-500 animate-pulse">
              Memeriksa ketersediaan jadwal...
            </div>
          ) : bookedDates.length > 0 ? (
            <div className="rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/30 p-5 text-xs text-amber-900 dark:text-amber-300 space-y-2">
              <div className="flex items-center gap-2">
                <IconCalendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="font-bold text-amber-950 dark:text-amber-200">
                  Jadwal Terpesan &amp; Jeda 24 Jam (Anti-Overlap)
                </h3>
              </div>
              <p className="text-amber-800 dark:text-amber-300">
                Unit ini tidak dapat disewa pada rentang jadwal berikut (termasuk jeda persiapan 24 jam setelah sewa berakhir):
              </p>
              <div className="flex flex-col gap-2 pt-1">
                {bookedDates.map((range, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-500/30 px-3 py-1.5 font-mono text-[11px] font-semibold text-amber-900 dark:text-amber-200 shadow-2xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <span>
                      {formatDateTime(range.start_date)} s/d {formatDateTime(range.end_date)}
                    </span>
                    {range.blocked_until && (
                      <span className="text-[10px] font-sans font-bold text-amber-700 dark:text-amber-400">
                        Jeda 24 jam s/d {formatDateTime(range.blocked_until)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Error jika jadwal booked-dates gagal dimuat */}
          {bookedDatesError && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
              {bookedDatesError}
            </div>
          )}

          {/* Section Ulasan & Rating Bintang */}
          <div className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Ulasan Pelanggan</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                    {vehicle.reviews?.length ?? vehicle.reviews_count ?? 0}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pengalaman nyata pelanggan yang telah menyewa armada ini.
                </p>
              </div>

              {/* Action Button: Tulis / Ubah Ulasan atau Ajakan Login */}
              {user ? (
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs font-bold transition shadow-xs self-start sm:self-auto"
                >
                  {userReview ? (
                    <>
                      <IconEdit className="w-3.5 h-3.5" />
                      <span>Ubah Ulasan Saya</span>
                    </>
                  ) : (
                    <>
                      <IconPlus className="w-3.5 h-3.5" />
                      <span>Tulis Ulasan</span>
                    </>
                  )}
                </button>
              ) : (
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-500/30 bg-blue-50/70 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 text-xs font-bold transition self-start sm:self-auto"
                >
                  <IconUser className="w-3.5 h-3.5" />
                  <span>Masuk untuk Mengulas</span>
                </Link>
              )}
            </div>

            {/* Banner Khusus Pengguna Tamu (Wajib Akun) */}
            {!user && (
              <div className="rounded-xl border border-blue-200/80 dark:border-blue-500/20 bg-gradient-to-r from-blue-50/80 to-indigo-50/40 dark:from-blue-950/20 dark:to-indigo-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs shadow-blue-500/30">
                    <IconStar className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      Pernah Menggunakan Armada Ini?
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                      Pengguna wajib memiliki akun dan masuk (login) terlebih dahulu untuk menulis ulasan dan memberikan rating bintang.
                    </p>
                  </div>
                </div>
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs whitespace-nowrap shadow-xs transition shrink-0"
                >
                  Masuk Sekarang →
                </Link>
              </div>
            )}

            {/* Banner Sukses Notifikasi Ulasan */}
            {reviewActionMsg && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2 animate-fade-in">
                <IconCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{reviewActionMsg}</span>
              </div>
            )}

            {/* Daftar Ulasan */}
            {vehicle.reviews === undefined ? (
              <div className="space-y-3 animate-pulse py-2">
                <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
              </div>
            ) : vehicle.reviews.length > 0 ? (
              <div className="space-y-3">
                {vehicle.reviews.map((review) => {
                  const isAuthor = user && review.user_id === user.id;
                  const canDelete = user && (isAuthor || user.role === "admin");
                  const userInitial = (review.user_name || "P").trim().charAt(0).toUpperCase();

                  return (
                    <div
                      key={review.id}
                      className={`rounded-xl border p-4 text-xs space-y-2 transition ${
                        isAuthor
                          ? "border-blue-300 dark:border-blue-500/40 bg-blue-50/30 dark:bg-blue-950/15"
                          : "border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        {/* Avatar & User Info */}
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {userInitial}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900 dark:text-white">
                                {review.user_name ?? "Pelanggan"}
                              </span>
                              {isAuthor && (
                                <span className="px-2 py-0.2 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                                  Ulasan Anda
                                </span>
                              )}
                              {review.is_verified && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
                                  <IconCheck className="w-2.5 h-2.5" />
                                  <span>Penyewa Terverifikasi</span>
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">
                              {new Date(review.created_at).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>

                        {/* Rating & Actions */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 text-amber-500 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 rounded-lg border border-amber-200/60 dark:border-amber-500/20">
                            {[...Array(review.rating || 5)].map((_, i) => (
                              <IconStar key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400 inline" />
                            ))}
                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300 ml-1">
                              {review.rating}/5
                            </span>
                          </div>

                          {/* Action Buttons for Author or Admin */}
                          {canDelete && (
                            <div className="flex items-center gap-1">
                              {isAuthor && (
                                <button
                                  type="button"
                                  onClick={() => setIsReviewModalOpen(true)}
                                  title="Ubah Ulasan"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 transition"
                                >
                                  <IconEdit className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(review.id)}
                                disabled={isDeletingReviewId === review.id}
                                title="Hapus Ulasan"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition disabled:opacity-40"
                              >
                                <IconTrash className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {review.comment && (
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed italic pl-10">
                          &ldquo;{review.comment}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-6 border border-dashed border-slate-200 dark:border-white/10 rounded-xl space-y-2">
                <IconStar className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada ulasan untuk armada ini.
                </p>
                {user ? (
                  <button
                    type="button"
                    onClick={() => setIsReviewModalOpen(true)}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Jadilah yang pertama memberikan ulasan!</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <span>Masuk untuk menjadi yang pertama memberikan ulasan!</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Form Pemesanan & Add-on (Sticky) */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-lg space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-white/10 pb-3">
              Formulir Reservasi Unit
            </h2>

            {unavailable ? (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-4 text-xs text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                Kendaraan ini sedang dalam jadwal perawatan bengkel dan belum bisa dipesan saat ini.
              </div>
            ) : (
              <form onSubmit={submit} className="space-y-4">
                {/* Rentang Waktu Mulai & Selesai (WITA 07:00 - 21:00) */}
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="start_date"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Tanggal Mulai
                      </label>
                      <input
                        id="start_date"
                        type="date"
                        name="start_date"
                        min={minBookingDate}
                        value={form.start_date}
                        onChange={setDate}
                        required
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="start_time"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Jam Ambil (WITA)
                      </label>
                      <input
                        id="start_time"
                        type="time"
                        name="start_time"
                        min="07:00"
                        max="21:00"
                        value={form.start_time}
                        onChange={setDate}
                        required
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="end_date"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Tanggal Selesai
                      </label>
                      <input
                        id="end_date"
                        type="date"
                        name="end_date"
                        min={form.start_date || minBookingDate}
                        value={form.end_date}
                        onChange={setDate}
                        required
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="end_time"
                        className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Jam Kembali (WITA)
                      </label>
                      <input
                        id="end_time"
                        type="time"
                        name="end_time"
                        min="07:00"
                        max="21:00"
                        value={form.end_time}
                        onChange={setDate}
                        required
                        className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 outline-none transition"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Jam operasional: <strong>07:00 – 21:00 WITA</strong>. Pemesanan hari ini minimal <strong>2 jam</strong> dari waktu sekarang
                    {isTodayClosed ? " (slot hari ini sudah tutup, paling cepat besok 07:00 WITA)." : "."}
                  </p>
                </div>

                {/* Peringatan Validasi Jam / Masa Inspeksi / Konflik Jadwal */}
                {liveTimeWarning && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                    {liveTimeWarning}
                  </div>
                )}

                {!liveTimeWarning && blockedByInspection && (
                  <div className="rounded-xl bg-indigo-50 dark:bg-indigo-950/40 p-3 text-xs text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800/40 space-y-1">
                    <p className="font-bold">Unit Masih dalam Konfirmasi Pasca-Pengembalian</p>
                    <p>
                      Pilih waktu mulai setelah <strong>{formatDateTime(inspectionBlockedUntil)}</strong> atau tunggu konfirmasi kesiapan admin.
                    </p>
                  </div>
                )}

                {conflictingDates.length > 0 && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <IconAlertTriangle className="w-4 h-4 text-rose-500 shrink-0 inline" />
                      <span>Jadwal Sewa Bentrok!</span>
                    </p>
                    <p>
                      Jadwal yang Anda pilih bertumpuk dengan pemesanan lain atau masa jeda 24 jam antar-sewa. Silakan pilih waktu lain.
                    </p>
                  </div>
                )}

                {/* Layanan Tambahan (Add-ons) */}
                {addons.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/10">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Opsi Layanan Tambahan (Opsional)
                    </label>
                    <div className="space-y-2">
                      {addons.map((addon) => {
                        const checked = form.addons.includes(addon.code);
                        return (
                          <label
                            key={addon.code}
                            className={`flex items-center justify-between rounded-xl border p-3 text-xs cursor-pointer transition ${
                              checked
                                ? "border-blue-600 bg-blue-50/60 dark:bg-blue-900/30"
                                : "border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800/60 hover:border-slate-300 dark:hover:border-white/20"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAddon(addon.code)}
                                className="h-4 w-4 rounded border-slate-300 dark:border-white/20 text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                              />
                              <span className="font-semibold text-slate-800 dark:text-slate-200">
                                {addon.name}
                              </span>
                            </div>
                            <span className="font-medium text-slate-600 dark:text-slate-400">
                              +{rupiah(addon.price_per_day)}/hari
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Notice Pembulatan Durasi (< 24 jam atau > 24 jam ganjil) */}
                {durationNotice && (
                  <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/40 p-3.5 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
                    <IconAlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-bold block">Pemberitahuan Pembulatan Durasi Sewa</span>
                      <p className="text-[11px] leading-relaxed">{durationNotice.message}</p>
                    </div>
                  </div>
                )}

                {/* Estimasi Biaya */}
                {days > 0 && (
                  <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-900/20 p-4 border border-blue-200/80 dark:border-blue-500/30 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Durasi Sewa:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {days} hari ({Math.round(hours * 10) / 10} jam)
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600 dark:text-slate-300">
                      <span>Tarif Dasar Armada:</span>
                      <span>{rupiah(vehicle.daily_rate * days)}</span>
                    </div>
                    {form.addons.length > 0 && (
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Layanan Tambahan:</span>
                        <span>
                          {rupiah(
                            (pricePerDay(vehicle, form.addons, addons) -
                              vehicle.daily_rate) *
                              days
                          )}
                        </span>
                      </div>
                    )}
                    <div className="border-t border-blue-200/80 dark:border-blue-500/20 pt-2 flex justify-between items-baseline font-bold">
                      <span className="text-blue-950 dark:text-blue-200">Estimasi Total:</span>
                      <span className="text-base text-blue-600 dark:text-blue-400 font-black">
                        {rupiah(estimate)}
                      </span>
                    </div>
                  </div>
                )}

                {formError && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                    {formError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={conflictingDates.length > 0 || Boolean(liveTimeWarning) || Boolean(blockedByInspection)}
                  className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 py-3.5 text-xs font-bold uppercase tracking-wider text-white shadow-md shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition transform active:scale-[0.99]"
                >
                  + Tambahkan ke Keranjang Sewa
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Modal Tulis / Edit Ulasan */}
      <ReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        vehicle={vehicle}
        existingReview={userReview}
        onSuccess={handleReviewSuccess}
      />
    </div>
  );
}