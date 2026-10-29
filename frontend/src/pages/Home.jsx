import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

export default function Home() {
  const { user } = useAuth();

  // Jika login sebagai Administrator, otomatis arahkan langsung ke dashboard manajemen armada
  if (user?.role === "admin") {
    return <Navigate to="/admin/vehicles" replace />;
  }

  return (
    <div className="space-y-16 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 text-white shadow-xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(20,184,166,0.2),transparent_50%)]" />

        <div className="relative mx-auto max-w-5xl px-6 py-16 sm:px-12 sm:py-24 text-center lg:text-left grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-700/60 px-3.5 py-1 text-xs font-semibold text-teal-200 ring-1 ring-inset ring-teal-400/30 backdrop-blur-sm">
              <span>🌴</span>
              <span>Layanan Sewa Mobil & Motor di Seluruh Bali</span>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-5xl lg:text-5xl leading-tight">
              Jelajahi Pulau Dewata dengan Armada Terbaik & Terpercaya
            </h1>

            <p className="text-sm sm:text-base text-teal-100/90 leading-relaxed max-w-xl">
              Sewa kendaraan impian Anda dengan sistem reservasi multi-item modern, jadwal anti-overlap otomatis, serta opsi supir lokal profesional. Cukup DP 30% untuk amankan unit Anda hari ini!
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Link
                to="/vehicles"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-teal-900 shadow-lg hover:bg-teal-50 transition transform hover:-translate-y-0.5"
              >
                <span>Lihat Katalog Armada</span>
                <span className="ml-2 font-bold">→</span>
              </Link>
              <Link
                to="/cart"
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-teal-300/40 bg-teal-800/40 px-6 py-3.5 text-sm font-bold text-white hover:bg-teal-700/50 transition backdrop-blur-sm"
              >
                Cek Keranjang Sewa
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm rounded-2xl bg-white/10 p-6 backdrop-blur-md border border-white/20 text-left space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-200">
                  Highlight Layanan
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-400/30">
                  Tersedia 24 Jam
                </span>
              </div>
              <ul className="space-y-3 text-xs text-teal-50">
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>Multi-Item Cart:</strong> Sewa 2 atau lebih unit mobil/motor sekaligus dalam 1 invoice.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>Anti-Overlap:</strong> Perlindungan bentrok jadwal sewa di level database.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>Add-on Fleksibel:</strong> Driver handal, GPS tracker, dan car seat anak.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-emerald-300 font-bold">✓</span>
                  <span><strong>DP 30%:</strong> Pelunasan fleksibel sebelum serah terima armada.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Statistik Bar */}
        <div className="border-t border-teal-700/50 bg-teal-950/40 px-6 py-5 backdrop-blur-sm">
          <div className="mx-auto max-w-5xl grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-2xl font-black text-white">15+ Unit</p>
              <p className="text-xs text-teal-200/80">Armada Pilihan</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">100%</p>
              <p className="text-xs text-teal-200/80">Anti-Overlap Jadwal</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">30% DP</p>
              <p className="text-xs text-teal-200/80">Uang Muka Terjangkau</p>
            </div>
            <div>
              <p className="text-2xl font-black text-white">4.9 / 5.0</p>
              <p className="text-xs text-teal-200/80">Rating Ulasan Pelanggan</p>
            </div>
          </div>
        </div>
      </section>

      {/* Keunggulan Kami */}
      <section className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Kenapa Memilih Kami?
          </h2>
          <p className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Solusi Sewa Kendaraan Terlengkap & Terpercaya di Bali
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: "🛡️",
              title: "Garansi Jadwal Pasti",
              desc: "Validasi anti-bentrok jadwal di database memastikan kendaraan yang Anda sewa selalu siap pada tanggal yang dipilih.",
            },
            {
              icon: "🛒",
              title: "Master-Detail Cart",
              desc: "Pesan beberapa kendaraan untuk rombongan keluarga atau teman sekaligus dalam satu keranjang belanja praktis.",
            },
            {
              icon: "👨‍✈️",
              title: "Driver Lokal Ramah",
              desc: "Tersedia pilihan driver profesional berpengalaman yang siap mengantar Anda ke destinasi wisata terbaik di Bali.",
            },
            {
              icon: "🧾",
              title: "Sistem Invoice Transparan",
              desc: "Rincian harga harian, add-on, dan perhitungan denda tertera transparan tanpa ada biaya tersembunyi.",
            },
          ].map((feat, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm transition hover:shadow-md hover:border-teal-600/30"
            >
              <span className="text-3xl">{feat.icon}</span>
              <h3 className="mt-4 text-base font-bold text-slate-900">
                {feat.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Langkah Mudah Sewa */}
      <section className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 shadow-sm space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800">
            Panduan Reservasi
          </h2>
          <p className="text-2xl font-black tracking-tight text-slate-900">
            4 Langkah Mudah Sewa Armada
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Pilih Kendaraan",
              desc: "Pilih mobil keluarga (MPV/SUV), city car, atau motor sesuai kebutuhan liburan Anda.",
            },
            {
              step: "02",
              title: "Tentukan Jadwal & Add-on",
              desc: "Tentukan tanggal mulai & selesai, serta centang add-on (driver, GPS, car seat).",
            },
            {
              step: "03",
              title: "Checkout & Bayar DP",
              desc: "Buat pesanan dan unggah bukti transfer DP 30% melalui rekening atau QRIS resmi.",
            },
            {
              step: "04",
              title: "Serah Terima Unit",
              desc: "Setelah diverifikasi admin, unit diantar langsung ke Bandara atau Hotel Anda di Bali.",
            },
          ].map((item, i) => (
            <div key={i} className="relative space-y-2">
              <span className="font-mono text-3xl font-black text-teal-800/30">
                {item.step}
              </span>
              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="pt-4 text-center">
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-teal-800 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-teal-900 transition"
          >
            Mulai Pesan Sekarang →
          </Link>
        </div>
      </section>

      {/* CTA Box */}
      <section className="rounded-3xl bg-slate-900 p-8 sm:p-12 text-white text-center space-y-4">
        <h2 className="text-2xl sm:text-3xl font-black">
          Siap Menjelajahi Keindahan Bali?
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
          Dapatkan penawaran harga sewa terbaik dengan kondisi armada prima, bersih, dan wangi siap menemani petualangan Anda.
        </p>
        <div className="pt-2">
          <Link
            to="/vehicles"
            className="inline-flex rounded-xl bg-teal-500 px-6 py-3 text-xs font-bold text-slate-950 shadow-md hover:bg-teal-400 transition"
          >
            Pilih Armada Sekarang
          </Link>
        </div>
      </section>
    </div>
  );
}
