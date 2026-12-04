import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { reviewService } from "../services/reviewService";
import { useAuth } from "../context/useAuth";
import {
  IconStar,
  IconCheck,
  IconX,
  IconAlertTriangle,
  IconCar,
  IconUser,
} from "./AdminIcons";

export default function ReviewModal({
  isOpen,
  onClose,
  vehicle,
  rentalItem = null,
  existingReview = null,
  onSuccess,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const ratingLabels = {
    1: "Sangat Buruk (1/5)",
    2: "Kurang Memuaskan (2/5)",
    3: "Cukup Baik (3/5)",
    4: "Bagus & Nyaman (4/5)",
    5: "Luar Biasa & Sangat Memuaskan (5/5)",
  };

  useEffect(() => {
    if (isOpen) {
      if (existingReview) {
        setRating(Number(existingReview.rating) || 5);
        setComment(existingReview.comment || "");
      } else {
        setRating(5);
        setComment("");
      }
      setHoverRating(0);
      setErrorMsg("");
      setIsSubmitting(false);
    }
  }, [isOpen, existingReview]);

  if (!isOpen || !vehicle) return null;

  const handleLoginRedirect = () => {
    onClose();
    navigate("/login", { state: { from: location } });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg("Anda wajib memiliki akun dan masuk (login) untuk mengulas.");
      return;
    }

    if (!rating || rating < 1 || rating > 5) {
      setErrorMsg("Pilih rating bintang antara 1 sampai 5.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const payload = {
        vehicle_id: vehicle.id,
        rating: Number(rating),
        comment: comment.trim() || null,
      };

      if (rentalItem?.id) {
        payload.rental_item_id = rentalItem.id;
      }

      const res = await reviewService.submitReview(payload);
      if (onSuccess) {
        onSuccess(res.data);
      }
      onClose();
    } catch (err) {
      console.error("Gagal mengirim ulasan:", err);
      setErrorMsg(
        err.response?.data?.message ||
          err.response?.data?.errors?.rating?.[0] ||
          err.response?.data?.errors?.comment?.[0] ||
          "Terjadi kesalahan saat menyimpan ulasan Anda."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-100 flex flex-col">
        {/* Header Modal */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 dark:bg-amber-500/15 text-amber-500 rounded-xl flex items-center justify-center shrink-0">
              <IconStar className="w-5 h-5 fill-amber-400 text-amber-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {existingReview ? "Ubah Ulasan & Rating" : "Tulis Ulasan & Rating"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bagikan pengalaman berkendara Anda bersama JimbaranDrive
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg transition"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        {!user ? (
          /* Warning State jika belum memiliki akun / login */
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto">
              <IconUser className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Wajib Memiliki Akun
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                Untuk menjaga kualitas ulasan yang terpercaya, fitur ulasan hanya dapat digunakan oleh pengguna yang telah memiliki akun terdaftar di JimbaranDrive.
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleLoginRedirect}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition"
              >
                Masuk / Daftar Akun
              </button>
            </div>
          </div>
        ) : (
          /* Form Ulasan */
          <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs font-medium">
            {errorMsg && (
              <div className="p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 rounded-lg flex items-center gap-2">
                <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Info Armada yang diulas */}
            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-white/10 flex items-center gap-3">
              {vehicle.image_url ? (
                <img
                  src={vehicle.image_url}
                  alt={vehicle.name}
                  className="w-14 h-10 object-cover rounded-lg border border-slate-200 dark:border-white/10 shrink-0"
                />
              ) : (
                <div className="w-14 h-10 bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center text-slate-400 shrink-0">
                  <IconCar className="w-5 h-5" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-slate-900 dark:text-slate-100 truncate text-xs">
                  {vehicle.name}
                </h4>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-mono">{vehicle.license_plate}</span>
                  {rentalItem && (
                    <>
                      <span>•</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <IconCheck className="w-3 h-3" />
                        <span>Sewa Terverifikasi</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Pemilih Rating Bintang Interaktif */}
            <div className="space-y-1.5 text-center py-2 bg-slate-50/50 dark:bg-slate-800/30 rounded-xl border border-slate-100 dark:border-white/5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Beri Nilai Kepuasan Anda <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 text-2xl transition hover:scale-125 focus:outline-hidden"
                      aria-label={`${star} Bintang`}
                    >
                      <span
                        className={`transition-colors ${
                          isFilled
                            ? "text-amber-400 drop-shadow-[0_2px_8px_rgba(251,191,36,0.5)]"
                            : "text-slate-300 dark:text-slate-600"
                        }`}
                      >
                        ★
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 transition-all">
                {ratingLabels[hoverRating || rating]}
              </p>
            </div>

            {/* Input Komentar / Testimoni */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Ulasan Pengalaman Anda
                </label>
                <span className="text-[10px] text-slate-400">
                  {comment.length}/1000 karakter
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1000}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Ceritakan impresi berkendara, kebersihan interior, kenyamanan AC, atau keramahan layanan serah terima..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none resize-none placeholder:text-slate-400 leading-relaxed"
              />
            </div>

            {/* Modal Actions */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/25 transition flex items-center gap-1.5 disabled:opacity-50"
              >
                <IconCheck className="w-4 h-4" />
                <span>{isSubmitting ? "Menyimpan Ulasan..." : "Kirim Ulasan"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
