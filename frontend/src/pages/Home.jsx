import { Link } from "react-router-dom";

export default function Home() {
  return (
    <section className="max-w-2xl py-8">
      <h1 className="text-4xl font-bold leading-tight">
        Sewa mobil di Bali, langsung dari rumah
      </h1>
      <p className="mt-4 text-lg text-stone-600">
        Pilih kendaraan, tentukan tanggal, tambahkan driver atau GPS bila perlu.
        Harga dihitung otomatis dan DP dibayar setelah pesanan dibuat.
      </p>
      <Link
        to="/vehicles"
        className="mt-6 inline-block rounded bg-teal-800 px-5 py-3 font-semibold text-white hover:bg-teal-900"
      >
        Lihat armada
      </Link>
    </section>
  );
}
