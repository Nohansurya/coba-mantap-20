import { useEffect } from "react";
import { SITE_CONFIG } from "../config/siteConfig";
import { IconFileText, IconX } from "./Icons";

export default function TermsModal({ isOpen, onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-[#1E293B] rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#E2E8F0] dark:border-white/10 text-[#1E293B] dark:text-[#F1F5F9]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <IconFileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Syarat &amp; Ketentuan Sewa</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Panduan &amp; kebijakan rental armada {SITE_CONFIG.brandName} ({SITE_CONFIG.locationFull})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white transition"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="rounded-xl p-3.5 bg-blue-50/70 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/40 text-blue-900 dark:text-blue-200">
            <strong>Ringkasan Cepat:</strong> Cukup siapkan KTP asli & SIM aktif saat serah terima kunci. Pembayaran DP 30% mengunci jadwal armada secara anti-bentrok.
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-sm text-[#1E293B] dark:text-[#F1F5F9]">
              1. Persyaratan Dokumen & Identitas
            </h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Penyewa wajib menunjukkan identitas asli (KTP / Paspor untuk WNA).</li>
              <li>Memiliki SIM A (untuk mobil) atau SIM C (untuk motor) yang masih berlaku.</li>
              <li>Akun pemesan harus sesuai dengan nama pada kartu identitas penyewa.</li>
            </ul>

            <h4 className="font-bold text-sm text-[#1E293B] dark:text-[#F1F5F9] pt-2">
              2. Ketentuan Uang Muka (DP) & Pelunasan
            </h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>DP minimal 30% wajib dibayarkan setelah checkout keranjang sewa.</li>
              <li>Sisa pelunasan 70% wajib dibayarkan di lokasi pada saat pengembalian armada bersama kalkulasi denda keterlambatan/kerusakan (jika ada).</li>
              <li>Jam operasional pengambilan &amp; pengembalian online berlaku pukul {SITE_CONFIG.operatingHours}.</li>
              <li>Jika DP tidak dibayar dalam batas waktu, reservasi otomatis dibatalkan sistem.</li>
            </ul>

            <h4 className="font-bold text-sm text-[#1E293B] dark:text-[#F1F5F9] pt-2">
              3. Penggunaan & Pengembalian Armada
            </h4>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Kendaraan hanya boleh beroperasi di dalam wilayah pulau Bali.</li>
              <li>Level bahan bakar saat kembali harus sama dengan saat serah terima unit keluar.</li>
              <li>Keterlambatan pengembalian unit dikenakan tarif denda overtime wajar per jam.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-slate-800/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition"
          >
            Saya Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
