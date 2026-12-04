import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/useCart";
import { extractErrors } from "../services/api";
import {
  deleteAccount,
  getProfile,
  updateProfile,
} from "../services/accountService";
import {
  IconUser,
  IconShield,
  IconLock,
  IconIdCard,
  IconCheck,
  IconAlertTriangle,
  IconTrash,
  IconX,
  IconFileText,
  IconArrowRight,
  IconCalendar,
} from "../components/Icons";

function formatJoinDate(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

export default function Profile() {
  const { user, loading: authLoading, updateUser, clearSession } = useAuth();
  const { clear: clearCart } = useCart();
  const navigate = useNavigate();

  const [profileUser, setProfileUser] = useState(user);
  const [stats, setStats] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    id_card_number: user?.id_card_number || "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);

  // Modal Hapus Akun (Soft Delete)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmChecked, setDeleteConfirmChecked] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login", { replace: true, state: { from: "/profile" } });
      return;
    }

    let active = true;
    getProfile()
      .then((res) => {
        if (!active) return;
        const freshUser = res.user;
        setProfileUser(freshUser);
        setStats(res.stats || null);
        setForm({
          name: freshUser?.name || "",
          phone: freshUser?.phone || "",
          id_card_number: freshUser?.id_card_number || "",
        });
        updateUser(freshUser);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractErrors(err).message);
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [authLoading, user?.id, navigate, updateUser]);

  if (authLoading || (!user && loadingProfile)) {
    return (
      <div className="flex justify-center py-20 text-slate-500 dark:text-slate-400 text-sm">
        Memuat informasi akun...
      </div>
    );
  }

  if (!user) return null;

  const isAdmin = (profileUser?.role || user.role) === "admin";
  const isNikLocked = Boolean((profileUser?.id_card_number || "").trim());

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
      };
      if (!isNikLocked) {
        payload.id_card_number = form.id_card_number.trim() || null;
      }

      const res = await updateProfile(payload);
      const updated = res.user;
      setProfileUser(updated);
      setForm({
        name: updated.name || "",
        phone: updated.phone || "",
        id_card_number: updated.id_card_number || "",
      });
      updateUser(updated);
      setSaveSuccess(res.message || "Informasi akun berhasil diperbarui.");
    } catch (err) {
      setSaveError(extractErrors(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      setDeleteError({ message: "Masukkan kata sandi Anda untuk konfirmasi." });
      return;
    }

    setDeleteBusy(true);
    setDeleteError(null);

    try {
      await deleteAccount(deletePassword);
      clearCart();
      clearSession();
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(extractErrors(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  const fieldError = (name) => saveError?.errors?.[name]?.[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 text-slate-800 dark:text-slate-100">
      {/* Header Halaman */}
      <div className="border-b border-[#E2E8F0] dark:border-white/10 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1E293B] dark:text-[#F1F5F9]">
            Informasi Akun
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Kelola biodata akun Anda, pantau ringkasan aktivitas sewa, dan atur keamanan akun.
          </p>
        </div>

        {isAdmin ? (
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition self-start sm:self-auto"
          >
            <IconShield className="w-4 h-4" />
            <span>Kembali ke Panel Admin</span>
          </Link>
        ) : (
          <Link
            to="/rentals"
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-4 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 transition self-start sm:self-auto"
          >
            <IconFileText className="w-4 h-4" />
            <span>Lihat Pesanan Saya</span>
            <IconArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {loadError && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <IconAlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* KOLOM KIRI: RINGKASAN AKUN & AKTIVITAS */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-5">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-sky-500 text-white flex items-center justify-center font-black text-3xl shadow-lg shadow-blue-500/25">
                {(profileUser?.name || user.name || "U").charAt(0).toUpperCase()}
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-[#1E293B] dark:text-[#F1F5F9]">
                  {profileUser?.name || user.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 break-all">
                  {profileUser?.email || user.email}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  isAdmin
                    ? "bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/40"
                    : "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40"
                }`}
              >
                {isAdmin ? (
                  <>
                    <IconShield className="w-3.5 h-3.5" />
                    <span>Administrator</span>
                  </>
                ) : (
                  <>
                    <IconUser className="w-3.5 h-3.5" />
                    <span>Pelanggan Terdaftar</span>
                  </>
                )}
              </span>
            </div>

            <div className="border-t border-slate-100 dark:border-white/10 pt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <IconCalendar className="w-3.5 h-3.5" />
                  <span>Bergabung</span>
                </span>
                <span className="font-semibold">
                  {formatJoinDate(profileUser?.created_at)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <IconIdCard className="w-3.5 h-3.5" />
                  <span>Status KTP/NIK</span>
                </span>
                {isNikLocked ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    <IconCheck className="w-3.5 h-3.5" />
                    <span>Tersimpan</span>
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    Belum Diisi
                  </span>
                )}
              </div>
            </div>

            {/* Ringkasan Pesanan (khusus pelanggan) */}
            {!isAdmin && (
              <div className="border-t border-slate-100 dark:border-white/10 pt-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Ringkasan Aktivitas Sewa
                </p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
                    <p className="text-lg font-black text-blue-600 dark:text-blue-400">
                      {loadingProfile ? "…" : stats?.total_rentals ?? 0}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Total
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
                    <p className="text-lg font-black text-amber-600 dark:text-amber-400">
                      {loadingProfile ? "…" : stats?.ongoing_rentals ?? 0}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Berjalan
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-white/5">
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                      {loadingProfile ? "…" : stats?.completed_rentals ?? 0}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      Selesai
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* KOLOM KANAN: FORM EDIT BIODATA + HAPUS AKUN */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Form Informasi Akun */}
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-5">
            <div className="border-b border-slate-100 dark:border-white/10 pb-4">
              <h2 className="text-base font-bold text-[#1E293B] dark:text-[#F1F5F9]">
                Biodata &amp; Kontak Akun
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perubahan data akan langsung tersimpan ke database dan digunakan pada transaksi sewa berikutnya.
              </p>
            </div>

            {saveSuccess && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-950/30 p-3.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between animate-fade-in">
                <span className="inline-flex items-center gap-2">
                  <IconCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{saveSuccess}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSaveSuccess(null)}
                  className="p-1 text-emerald-600 dark:text-emerald-400"
                >
                  <IconX className="w-4 h-4" />
                </button>
              </div>
            )}

            {saveError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/30 p-3.5 text-xs font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-2">
                <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{saveError.message}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {/* Email (Read-Only) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="profile-email"
                    className="font-bold text-slate-700 dark:text-slate-300"
                  >
                    Alamat Email
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400">
                    <IconLock className="w-3 h-3" />
                    <span>Tidak dapat diubah</span>
                  </span>
                </div>
                <input
                  id="profile-email"
                  type="email"
                  value={profileUser?.email || user.email || ""}
                  disabled
                  readOnly
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800/80 px-3.5 py-2.5 text-xs text-slate-500 dark:text-slate-400 cursor-not-allowed"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Nama Lengkap */}
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Nama sesuai KTP"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 px-3.5 py-2.5 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                  {fieldError("name") && (
                    <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                      {fieldError("name")}
                    </p>
                  )}
                </div>

                {/* Nomor HP / WhatsApp */}
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Nomor HP / WhatsApp <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="profile-phone"
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Contoh: 081246538295"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 px-3.5 py-2.5 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                  {fieldError("phone") && (
                    <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                      {fieldError("phone")}
                    </p>
                  )}
                </div>
              </div>

              {/* Nomor KTP / Identitas (Sekali Isi / Terkunci Setelah Terisi) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="profile-nik"
                    className="font-bold text-slate-700 dark:text-slate-300"
                  >
                    Nomor KTP (NIK) / Paspor
                  </label>
                  {isNikLocked && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                      <IconLock className="w-3 h-3" />
                      <span>Terkunci (Sekali Isi)</span>
                    </span>
                  )}
                </div>
                <input
                  id="profile-nik"
                  type="text"
                  value={form.id_card_number}
                  disabled={isNikLocked}
                  readOnly={isNikLocked}
                  onChange={(e) => setForm({ ...form, id_card_number: e.target.value })}
                  placeholder="Masukkan 16 digit NIK KTP atau nomor paspor"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-xs font-mono transition ${
                    isNikLocked
                      ? "border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                      : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 focus:bg-white dark:focus:bg-slate-800 text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-blue-500"
                  }`}
                />
                {fieldError("id_card_number") ? (
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                    {fieldError("id_card_number")}
                  </p>
                ) : (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    {isNikLocked
                      ? "Nomor identitas sudah tersimpan dan dikunci otomatis untuk menjaga keabsahan data penyewa."
                      : "Perhatian: Nomor KTP (NIK) hanya dapat diisi satu kali dan akan langsung terkunci setelah disimpan."}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-60 cursor-pointer"
                >
                  <IconCheck className="w-4 h-4" />
                  <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Card 2: Zona Hapus Akun (Soft Delete) */}
          <div className="rounded-2xl border border-rose-200/80 dark:border-rose-900/40 bg-white dark:bg-[#1E293B] p-6 shadow-[0_4px_20px_0_rgba(34,41,47,0.05)] dark:shadow-[0_4px_20px_0_rgba(0,0,0,0.35)] space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <IconTrash className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-rose-700 dark:text-rose-400">
                  Hapus Akun
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Menghapus akun akan menonaktifkan akses login Anda secara permanen. Riwayat transaksi sewa dan ulasan sebelumnya tetap tersimpan dengan aman untuk kebutuhan arsip operasional.
                </p>
              </div>
            </div>

            {stats && !stats.can_delete_account ? (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/40 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <IconAlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{stats.delete_block_reason}</span>
              </div>
            ) : (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loadingProfile}
                  onClick={() => {
                    setDeletePassword("");
                    setDeleteConfirmChecked(false);
                    setDeleteError(null);
                    setDeleteModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-300 dark:border-rose-700/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300 transition cursor-pointer disabled:opacity-50"
                >
                  <IconTrash className="w-4 h-4" />
                  <span>Hapus Akun Saya</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Hapus Akun */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1E293B] p-6 shadow-2xl space-y-4 text-[#1E293B] dark:text-[#F1F5F9]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <IconAlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold">Konfirmasi Hapus Akun</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tindakan ini tidak dapat dibatalkan sendiri
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteBusy}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Setelah dihapus, Anda tidak akan bisa masuk lagi menggunakan email{" "}
              <strong className="text-slate-900 dark:text-white">{profileUser?.email || user.email}</strong>.
              Masukkan kata sandi Anda saat ini untuk melanjutkan.
            </p>

            {deleteError && (
              <div className="rounded-xl border border-rose-200 dark:border-rose-800/40 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {deleteError.errors?.password?.[0] ||
                  deleteError.errors?.account?.[0] ||
                  deleteError.message}
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4 text-xs">
              <div>
                <label
                  htmlFor="delete-account-password"
                  className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Kata Sandi Saat Ini <span className="text-rose-500">*</span>
                </label>
                <input
                  id="delete-account-password"
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Masukkan kata sandi akun Anda"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs text-[#1E293B] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={deleteConfirmChecked}
                  onChange={(e) => setDeleteConfirmChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-rose-600 cursor-pointer"
                />
                <span className="text-xs text-slate-600 dark:text-slate-300 leading-normal">
                  Saya memahami bahwa akun saya akan dinonaktifkan dan saya akan langsung keluar dari sesi ini.
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  disabled={deleteBusy}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={deleteBusy || !deletePassword || !deleteConfirmChecked}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {deleteBusy ? "Menghapus..." : "Ya, Hapus Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
