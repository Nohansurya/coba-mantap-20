import { useState, useEffect } from "react";
import {
  IconFileText,
  IconX,
  IconAlertTriangle,
  IconClock,
  IconGasPump,
  IconIdCard,
  IconCar,
  IconRotateCcw,
  IconCreditCard,
} from "./Icons";

export default function TermsAndConditionsModal({
  isOpen,
  onClose,
  onAccept,
  showAcceptButton = true,
}) {
  const [agreed, setAgreed] = useState(false);

  // Reset persetujuan saat modal dibuka kembali
  useEffect(() => {
    if (isOpen) {
      setAgreed(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAccept = () => {
    if (!agreed && showAcceptButton) return;
    if (onAccept) onAccept();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="relative bg-white dark:bg-[#1E293B] rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 dark:border-white/10 flex flex-col max-h-[90vh] animate-scale-up text-slate-800 dark:text-slate-100">
        {/* Header Modal */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <IconFileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                Syarat & Ketentuan Sewa Kendaraan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perjanjian resmi &amp; aturan pemakaian armada JimbaranDrive (Jimbaran, Bali)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg p-1 text-base transition"
            aria-label="Tutup"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Isi Syarat & Ketentuan (Scrollable Area) */}
        <div className="p-6 overflow-y-auto text-xs text-slate-700 dark:text-slate-300 space-y-5 leading-relaxed">
          {/* Highlight Penting */}
          <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 p-4 flex items-start gap-3">
            <IconAlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="block font-bold text-amber-900 dark:text-amber-300">
                Harap Baca Dengan Teliti Sebelum Melanjutkan
              </strong>
              <p className="text-[11px] text-amber-800 dark:text-amber-400 leading-relaxed">
                Seluruh pesanan sewa tunduk pada peraturan operasional dan ketentuan denda di bawah ini demi kenyamanan dan keselamatan perjalanan Anda di Bali.
              </p>
            </div>
          </div>

          {/* Klausul 1: Aturan Waktu & Keterlambatan */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconClock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>1. Jam Operasional, Pembulatan Durasi &amp; Denda Keterlambatan</span>
            </h3>
            <p>
              Sistem penyewaan berbasis tanggal &amp; jam (WITA) dengan ketentuan operasional dan perhitungan tarif sebagai berikut:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-600 dark:text-slate-300">
              <li>
                <strong>Jam Operasional Pemesanan Online:</strong> Pengambilan dan jadwal pengembalian unit saat pemesanan hanya dilayani pada pukul{" "}
                <span className="font-bold text-blue-700 dark:text-blue-300">07:00 – 21:00 WITA</span>. Pemesanan di hari yang sama minimal dilakukan <strong>2 jam</strong> sebelum waktu pengambilan.
              </li>
              <li>
                <strong>Pembulatan Tarif Durasi Sewa:</strong>
                <ul className="list-circle pl-5 mt-1 space-y-1">
                  <li>
                    Sewa kurang dari 24 jam (misal 09:00 – 15:00) tetap dikenakan tarif minimal <strong>1 hari penuh (24 jam)</strong> dan bebas denda keterlambatan selama pengembalian tidak melewati 24 jam dari waktu pengambilan.
                  </li>
                  <li>
                    Sewa lebih dari 24 jam yang bukan kelipatan 24 jam (misal 28 jam) otomatis dibulatkan ke atas per 24 jam (menjadi 2 hari). Batas akhir bebas denda mengikuti total hari yang dibayar (waktu ambil + jumlah hari &times; 24 jam).
                  </li>
                </ul>
              </li>
              <li>
                <strong>Toleransi Keterlambatan 15 Menit:</strong> Keterlambatan pengembalian sampai dengan <strong>15 menit</strong> dari batas waktu bebas denda tidak dikenakan biaya. Apabila melewati 15 menit (16 – 60 menit), dibulatkan menjadi <strong>1 jam keterlambatan</strong> (begitu pula jam berikutnya dibulatkan ke atas per jam).
              </li>
              <li>
                <strong>Keterlambatan 1 s.d. 6 Jam Pertama:</strong> Dikenakan denda sebesar{" "}
                <span className="font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800/40">
                  10% per jam
                </span>{" "}
                dari tarif sewa harian unit armada terkait.
              </li>
              <li>
                <strong>Keterlambatan Melebihi 6 Jam:</strong> Sistem secara otomatis menetapkan denda sebesar{" "}
                <span className="font-bold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-1.5 py-0.5 rounded border border-rose-200 dark:border-rose-800/40">
                  1 Hari Penuh (100% Tarif Harian)
                </span>{" "}
                dengan pembulatan ke atas per siklus 24 jam.
              </li>
            </ul>
          </div>

          {/* Klausul 2: Bahan Bakar (BBM) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconGasPump className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>2. Kebijakan Bahan Bakar (BBM)</span>
            </h3>
            <p>
              Kendaraan diserahkan dalam kondisi siap jalan dan kebutuhan bahan bakar selama masa pemakaian menjadi tanggung jawab penyewa.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Penyewa diimbau mengembalikan unit armada dengan bahan bakar yang cukup untuk perjalanan menuju pool tanpa dikenakan biaya tambahan bahan bakar.
              </li>
            </ul>
          </div>

          {/* Klausul 3: Persyaratan Dokumen & Identitas */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconIdCard className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>3. Dokumen Wajib Saat Serah Terima (Handover)</span>
            </h3>
            <p>
              Pada saat petugas menyerahkan unit kendaraan di lokasi pertemuan (Pool, Bandara Ngurah Rai, atau Hotel):
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Penyewa wajib menunjukkan <strong>KTP fisik asli</strong> yang masih berlaku sesuai nama akun pemesan.
              </li>
              <li>
                Wajib memiliki <strong>SIM yang sah</strong> (SIM A untuk mobil atau SIM C untuk sepeda motor).
              </li>
              <li>
                Petugas berhak menolak serah terima kendaraan tanpa pengembalian uang muka jika identitas atau SIM tidak dapat dibuktikan keabsahannya.
              </li>
            </ul>
          </div>

          {/* Klausul 4: Inspeksi Fisik & Tanggung Jawab Kerusakan */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconCar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>4. Kondisi Fisik, Kerusakan, & Kebersihan Armada</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Petugas dan penyewa akan melakukan inspeksi fisik bersama (<em>joint inspection</em>) dan mendokumentasikan foto kondisi awal sebelum serah terima kunci.
              </li>
              <li>
                Kerusakan fisik yang terjadi selama masa sewa (baret, penyok, kaca retak, velg tergores, kehilangan kelengkapan STNK/kunci) menjadi tanggung jawab penyewa dan akan dicatat sebagai <strong>Denda Kerusakan (<em>Damage Fine</em>)</strong> saat pengembalian.
              </li>
              <li>
                Dilarang keras merokok di dalam kabin kendaraan. Pelanggaran dikenakan biaya salon interior sebesar Rp 250.000.
              </li>
            </ul>
          </div>

          {/* Klausul 5: Pengembalian Parsial (Partial Return) */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconRotateCcw className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>5. Pengembalian Parsial (Partial Return)</span>
            </h3>
            <p>
              Untuk pemesanan yang menyewa lebih dari satu unit kendaraan dalam 1 invoice (<em>Multi-Item Cart</em>):
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Penyewa berhak mengembalikan unit armada secara terpisah/bertahap sesuai jadwal berakhir masing-masing unit tanpa harus menunggu seluruh unit kembali bersamaan.
              </li>
              <li>
                Unit yang telah dikembalikan akan langsung diperiksa kondisi fisiknya dan dibebaskan dari tanggungan sewa penyewa.
              </li>
            </ul>
          </div>

          {/* Klausul 6: Pembayaran Uang Muka (DP), Pelunasan & Ketentuan Pembatalan */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <IconCreditCard className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>6. Uang Muka (DP), Pelunasan &amp; Ketentuan Pembatalan</span>
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>
                Uang muka (DP) minimal 30% wajib dibayarkan dan diverifikasi oleh admin agar jadwal unit terkunci permanen (<em>anti-overlap</em>).
              </li>
              <li>
                Sisa pembayaran sewa (pelunasan) wajib dilakukan di lokasi pada saat pengembalian armada bersama kalkulasi denda keterlambatan/kerusakan (jika ada).
              </li>
              <li>
                <strong>Pembatalan Sebelum DP Diverifikasi:</strong> Pesanan berstatus menunggu pembayaran DP dapat dibatalkan langsung tanpa biaya.
              </li>
              <li>
                <strong>Pengajuan Pembatalan Setelah DP Terverifikasi:</strong> Penyewa dapat mengajukan pembatalan sebelum serah terima unit dengan menyertakan alasan yang kuat untuk ditinjau admin. Ketentuan pengembalian DP mengacu pada waktu pengajuan terhadap jadwal mulai sewa paling awal:
                <ul className="list-circle pl-5 mt-1 space-y-1">
                  <li>
                    <strong>Pengajuan &ge; H-1 (24 jam sebelum serah terima) &amp; disetujui admin:</strong> Penyewa berhak menerima <strong>Refund 50% DP</strong> (50% sisanya menjadi biaya pembatalan). Penyewa wajib mengisi nomor rekening bank tujuan saat pengajuan.
                  </li>
                  <li>
                    <strong>Pengajuan &lt; 24 jam sebelum serah terima:</strong> Admin tetap dapat meninjau pengajuan, namun{" "}
                    <strong className="text-rose-700 dark:text-rose-400">
                      Uang Muka (DP) hangus 100% (tidak dapat dikembalikan)
                    </strong>.
                  </li>
                </ul>
              </li>
              <li>
                <strong>Pembatalan oleh Admin:</strong> Admin berhak membatalkan transaksi secara langsung apabila ditemukan transaksi tidak sah (0% refund). Setelah kendaraan diserahterimakan (<em>active</em>), pembatalan tidak dapat dilakukan.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Modal: Checkbox & Tombol Aksi */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-white/10 bg-slate-50/80 dark:bg-slate-800/80 rounded-b-3xl space-y-3">
          {showAcceptButton ? (
            <>
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300 leading-normal font-medium">
                  Saya telah membaca, memahami, dan menyetujui seluruh{" "}
                  <strong className="text-slate-900 dark:text-white">Syarat & Ketentuan</strong> di atas, termasuk formula denda keterlambatan (10%/jam s.d. 6 jam & tarif harian jika &gt; 6 jam) serta kewajiban dokumen identitas.
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!agreed}
                  onClick={handleAccept}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-xs font-bold text-white shadow-md shadow-blue-500/25 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <span>Setujui & Lanjutkan ke Pembayaran</span>
                  <span>→</span>
                </button>
              </div>
            </>
          ) : (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition shadow-sm"
              >
                Tutup Dokumen
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}