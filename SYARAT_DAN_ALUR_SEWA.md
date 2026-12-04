# Syarat, Ketentuan, Alur, dan Batasan Sistem Sewa — JimbaranDrive

Dokumen ini menjelaskan secara lengkap seluruh **alur bisnis**, **aturan operasional**, **rumus perhitungan**, dan **batasan validasi** yang benar-benar diterapkan di sistem **JimbaranDrive** (Pool Jimbaran, Bali), baik di sisi **Backend (Laravel API)** maupun **Frontend (React)**.

---

## 1. Ringkasan Parameter & Konfigurasi Sistem

Seluruh aturan waktu menggunakan zona waktu **WITA (`Asia/Makassar`)** dan terpusat di [`backend/config/rental.php`](backend/config/rental.php).

| Parameter | Nilai Default | Keterangan |
|---|---|---|
| Zona Waktu | `Asia/Makassar` (WITA) | Acuan seluruh jadwal booking, batas waktu, dan denda |
| Lokasi Pool | Jimbaran, Bali | Pool utama operasional |
| Jam Operasional Pemesanan | `07:00 – 21:00 WITA` | Jam ambil & jadwal kembali saat customer memesan |
| Jeda Pesan Hari Sama (*Lead Time*) | `2 jam` | Minimal waktu pengambilan adalah 2 jam dari waktu sekarang |
| Durasi Sewa Maksimal | `30 hari` | Batas maksimal durasi per item kendaraan |
| Batas Pesan Jauh Hari (*Advance*) | `365 hari` | Maksimal 1 tahun ke depan dari waktu sekarang |
| Maksimal Item per Checkout | `10 unit` | Maksimal item dalam 1 keranjang / 1 invoice |
| Maksimal Pesanan `pending` per User | `3 invoice` | Mencegah monopoli jadwal oleh 1 akun tanpa bayar DP |
| Uang Muka (DP) | `30%` dari `grand_total` | Wajib diverifikasi admin agar status menjadi `approved` |
| Batas Waktu Bayar DP | `120 menit` (2 jam) | Lewat batas tanpa bukti bayar → dibatalkan otomatis sistem |
| Jeda Antar-Sewa (*Buffer*) | `24 jam` | Jeda persiapan/inspeksi setelah akhir masa sewa efektif |
| Masa Konfirmasi Pasca-Kembali | `24 jam` | Status `inspection` otomatis kembali `available` jika lewat 24 jam |
| Toleransi Keterlambatan (*Grace Period*) | `15 menit` | Telat `0–15 menit` bebas denda; `>= 16 menit` dibulatkan ke atas per jam |
| Denda Telat Tier 1 (`1 – 6 jam`) | `10% / jam` × tarif harian | Dihitung per jam (pembulatan ke atas) |
| Denda Telat Tier 2 (`> 6 jam`) | `100% / hari` × tarif harian | Pembulatan ke atas per siklus 24 jam |
| Refund Pembatalan `>= H-1` (≥ 24 jam) | `50%` dari DP terverifikasi | Jika pengajuan disetujui admin (wajib isi nomor rekening) |
| Pembatalan `< 24 jam` / Force Cancel | `0%` (DP hangus 100%) | Berlaku untuk ajuan `< 24 jam` atau pembatalan paksa oleh admin |
| Format & Ukuran Bukti Upload | `JPG, PNG, PDF` maks `2 MB` | Berlaku untuk bukti bayar DP & bukti transfer refund |

---

## 2. Alur Sewa End-to-End

```mermaid
flowchart TD
    A["1. Customer Daftar / Login"] --> B["2. Pilih Kendaraan, Tanggal & Jam (07:00-21:00 WITA) + Add-on"]
    B --> C["3. Masukkan ke Keranjang (Multi-Item, maks 10 unit)"]
    C --> D["4. Checkout -> Status Invoice: PENDING"]
    D --> E{"Bayar DP 30% dalam 120 menit?"}
    E -- "Tidak / Lewat 2 jam" --> X1["Auto-Cancel oleh Scheduler -> CANCELLED"]
    E -- "Batal sendiri oleh Customer" --> X2["Batal Langsung (0 biaya) -> CANCELLED"]
    E -- "Upload Bukti DP / Pilih Tunai" --> F["5. Admin Verifikasi Pembayaran DP"]
    F -- "Ditolak (wajib alasan)" --> E
    F -- "Disetujui" --> G["Status Invoice: APPROVED (Siap Serah Terima)"]
    G --> H{"Pengajuan Batal / Force Cancel?"}
    H -- "Ajuan >= 24 jam & Disetujui" --> X3["CANCELLED -> Admin Transfer Refund 50% DP + Upload Bukti"]
    H -- "Ajuan < 24 jam / Force Cancel" --> X4["CANCELLED (DP Hangus 100%)"]
    H -- "Lanjut Sewa (start_date <= now)" --> I["6. Admin Serah Terima + Checklist Semua Unit -> ACTIVE"]
    I --> J["7. Pengembalian Unit (Bisa Parsial) + Hitung Denda + Pelunasan 70%"]
    J --> K["Unit Masuk Status INSPECTION (24 jam)"]
    K --> L{"Konfirmasi Admin / Lewat 24 Jam"}
    L -- "Siap Sewa / Auto >24 jam" --> M["Unit: AVAILABLE"]
    L -- "Perlu Perbaikan" --> N["Unit: MAINTENANCE"]
    J --> O{"Semua unit di invoice sudah kembali?"}
    O -- "Belum" --> I
    O -- "Sudah" --> P["Status Invoice: COMPLETED -> Customer Dapat Memberi Ulasan"]
```

---

## 3. Aturan Akun, Autentikasi, dan Hak Akses

1. **Peran Pengguna (`role`):**
   - **Tamu (*Guest*):** Dapat melihat beranda, katalog kendaraan, detail kendaraan, jadwal terpesan, kategori, add-on, dan ulasan. Tidak dapat checkout atau menulis ulasan.
   - **Penyewa (*Customer*):** Setiap registrasi baru (`POST /api/register`) **otomatis** diberi role `customer` (field `role` dari request diabaikan demi keamanan).
   - **Administrator (`admin`):** Mengakses seluruh endpoint `/api/admin/*` dan panel admin (`/admin/*`).
2. **Validasi Registrasi & Login:**
   - Wajib mengisi: `name` (maks 100), `email` (unik, maks 150), `phone` (maks 20), `password` (minimal 8 karakter + konfirmasi). `id_card_number` (KTP) bersifat opsional saat daftar, namun KTP fisik asli tetap wajib saat serah terima.
   - Endpoint `POST /api/login` dibatasi *rate limit* **maksimal 10 percobaan per menit**.
3. **Isolasi Data:**
   - Customer hanya boleh melihat, membayar, dan membatalkan invoice miliknya sendiri (akses invoice orang lain dibalas `404`).

---

## 4. Aturan Status Kendaraan (Armada)

Status pada tabel `vehicles` menggambarkan **kondisi fisik unit saat ini**, bukan jadwal masa depan:

| Status Armada | Arti | Bisa Dipesan Customer? |
|---|---|---|
| `available` (Tersedia) | Unit secara fisik ada di pool Jimbaran | **Ya**, untuk jadwal yang tidak bentrok dengan booking lain |
| `rented` (Sedang Disewa) | Unit sedang dibawa penyewa (`handover` sudah dilakukan) | **Ya**, untuk tanggal di masa depan setelah jadwal aktif + jeda 24 jam selesai |
| `inspection` (Menunggu Konfirmasi) | Unit baru saja dikembalikan dan sedang dalam masa pengecekan 24 jam | **Ya**, hanya untuk jadwal mulai **`>= ready_at`** (setelah masa 24 jam selesai, atau langsung terbuka jika admin mengonfirmasi *Siap Disewa*) |
| `maintenance` (Perawatan/Servis) | Unit sedang di bengkel / perbaikan | **Tidak bisa dipesan sama sekali** sampai admin mengubah statusnya kembali |

> **Catatan Penting (Soft Delete):** Kendaraan yang masih terkait transaksi `pending` atau `active` **tidak dapat dihapus** oleh admin. Jika sudah aman dihapus, sistem menggunakan *soft delete* sehingga riwayat transaksi lama tetap menampilkan nama & plat kendaraan tersebut.

---

## 5. Aturan Jadwal, Pembulatan Durasi, dan Anti-Overlap

### A. Batasan Pengisian Jadwal
1. **Jam Operasional:** Waktu pengambilan (`start_date`) dan jadwal pengembalian (`end_date`) saat customer memesan hanya dilayani pukul **`07:00 – 21:00 WITA`**.
2. **Minimal Jarak Pemesanan:** Waktu ambil minimal **2 jam dari waktu sekarang (WITA)**. Jika hari ini sudah lewat pukul `19:00 WITA` (sehingga +2 jam melewati `21:00`), pemesanan paling cepat otomatis bergeser ke besok.
3. **Rentang Valid:**
   - `end_date` wajib lebih besar dari `start_date`.
   - Durasi sewa maksimal **30 hari** per item.
   - Tanggal mulai maksimal **365 hari** ke depan.
4. **Pembatasan Anti-Monopoli:**
   - Maksimal **10 item** dalam 1 kali checkout.
   - Maksimal **3 invoice berstatus `pending`** (menunggu DP) secara bersamaan per akun customer.

### B. Rumus Pembulatan Durasi & Batas Akhir Bebas Denda (`effective_end_date`)
Tarif sewa dihitung dalam kelipatan **1 hari (24 jam)** dengan pembulatan ke atas:
- $\text{total\_days} = \max\left(1, \lceil \text{durasi\_menit} / 1440 \rceil\right)$
- $\text{effective\_end\_date} = \max(\text{end\_date}, \text{start\_date} + \text{total\_days} \times 24\text{ jam})$

**Contoh nyata:**
- **Sewa < 24 jam:** Ambil `05 Des 09:00`, kembali `05 Des 15:00` (6 jam) → tetap dihitung **1 hari (24 jam)**. Batas bebas denda adalah `06 Des 09:00` (+ toleransi 15 menit s/d `09:15`).
- **Sewa kelipatan 24 jam:** Ambil `05 Des 09:00`, kembali `07 Des 09:00` (48 jam) → dihitung **2 hari**. Batas bebas denda `07 Des 09:00` (+ toleransi 15 menit).
- **Sewa > 24 jam tidak bulat:** Ambil `05 Des 09:00`, kembali `06 Des 13:00` (28 jam) → dibulatkan ke atas menjadi **2 hari (48 jam)**. Batas bebas denda mengikuti masa yang dibayar, yaitu `07 Des 09:00`.

### C. Mekanisme Anti-Overlap & Jeda 24 Jam (*Buffer*)
Untuk mencegah tabrakan jadwal sekaligus memberi waktu cuci/inspeksi antar penyewa, setiap item sewa memblokir kalender hingga:
- $\text{blocked\_until} = \text{effective\_end\_date} + 24\text{ jam}$

Dua jadwal dianggap **bentrok (ditolak)** jika:
$$\text{start\_lama} < \text{blocked\_until\_baru} \quad \text{DAN} \quad \text{blocked\_until\_lama} > \text{start\_baru}$$

- **Yang mengunci jadwal:** Semua item sewa yang **belum dikembalikan (`status != returned`)** dari invoice yang **tidak dibatalkan (`status != cancelled`)** — termasuk invoice yang masih `pending` (menunggu verifikasi DP) dan `approved`.
- **Proteksi Konkurensi:** Saat checkout, backend memakai `DB::transaction` dan `lockForUpdate()` pada baris kendaraan sehingga dua customer yang menekan checkout di detik yang sama tidak bisa "kebobolan" jadwal yang sama.

> **Contoh kenapa unit `Tersedia` bisa menolak tanggal tertentu:**
> Misal Honda Brio status fisiknya `Tersedia`, tetapi sudah ada pesanan `05 Des 10:00 – 07 Des 10:00`. Maka rentang hingga **`08 Des 10:00`** (termasuk jeda 24 jam) terkunci. Jika ada customer mencoba pesan `04 Des`, masa sewa 1 hari + jeda 24 jamnya melewati `05 Des 10:00` sehingga ikut ditolak. Unit baru bisa dipesan lagi mulai **`08 Des 10:00 WITA` ke atas**.

---

## 6. Perhitungan Harga, Add-on, dan Pembayaran DP

### A. Harga & Add-on (Dihitung 100% di Server)
Frontend hanya mengirimkan **kode add-on**, sedangkan subtotal dan grand total selalu dihitung ulang oleh server agar tidak dapat dimanipulasi.

| Kode Add-on | Nama Layanan | Tarif / Hari |
|---|---|---|
| `driver` | Jasa Driver Profesional | Rp 150.000 |
| `child_seat` | Car Seat Anak | Rp 50.000 |
| `gps` | GPS Tracker | Rp 25.000 |

Rumus per item:
$$\text{subtotal\_item} = (\text{daily\_rate} + \sum \text{tarif\_addon\_terpilih}) \times \text{total\_days}$$
$$\text{grand\_total} = \sum \text{subtotal\_item}$$

### B. Ketentuan Pembayaran DP (30%)
1. **Nominal DP:** Otomatis dihitung server sebesar **`30% × grand_total`**.
2. **Metode Pembayaran:** `transfer` (Transfer Bank), `qris` (QRIS), atau `cash` (Tunai).
3. **Bukti Pembayaran:**
   - Wajib diunggah untuk `transfer` dan `qris` (format `JPG`, `JPEG`, `PNG`, atau `PDF`, maksimal **2 MB**).
   - Untuk `cash`, unggah bukti tidak diwajibkan.
4. **Satu DP Aktif per Invoice:** Customer tidak bisa mengirim DP ganda jika sudah ada DP berstatus `pending` atau `verified`. Jika DP sebelumnya `rejected` oleh admin, customer boleh mengunggah ulang bukti DP baru.
5. **Auto-Cancel DP Kadaluarsa (120 Menit):**
   - Scheduler (`rentals:expire-unpaid`) berjalan **setiap menit**.
   - Jika invoice berstatus `pending` sudah melewati **120 menit (2 jam)** sejak dibuat dan belum ada pembayaran berstatus `pending`/`verified`, sistem otomatis mengubah status menjadi `cancelled` (*"Dibatalkan otomatis: DP tidak dibayar"*) dan membebaskan jadwal unit.
6. **Verifikasi Admin:**
   - Saat admin **menyetujui (verify)** DP, status invoice otomatis naik dari `pending` → `approved`.
   - Admin **dilarang** memverifikasi pembayaran untuk invoice yang sudah `cancelled` (sistem akan menolak dengan error validasi; pembayaran harus ditolak).
   - Saat admin **menolak (reject)** pembayaran, kolom alasan (`reject_reason`, maks 500 karakter) **wajib diisi**.

---

## 7. Serah Terima Armada (*Handover*)

Serah terima fisik dicatat oleh admin melalui `PUT /api/admin/rentals/{rental}/handover` dengan ketentuan ketat:
1. **Status Invoice** wajib `approved` (DP sudah terverifikasi).
2. **Tidak Ada Pengajuan Batal:** Jika `cancellation_status === 'requested'`, serah terima diblokir sampai admin memutus pengajuan pembatalan terlebih dahulu.
3. **Validasi Waktu Mulai:** Serah terima **tidak bisa dilakukan sebelum waktu mulai sewa tiba** (`start_date <= now`).
4. **Checklist Fisik Wajib untuk Seluruh Unit:** Setiap unit dalam invoice harus diisi checklist-nya:
   - `fuel_level`: `empty` | `quarter` | `half` | `three_quarter` | `full`
   - `body_condition`: `baik` | `lecet` | `rusak`
   - `accessories_complete`: `true` / `false`
   - `documents_complete`: `true` / `false`
   - `notes`: opsional (maks 500 karakter)
5. **Dokumen Fisik Penyewa:** Penyewa wajib menunjukkan **KTP asli** (sesuai nama akun) dan **SIM A (mobil) / SIM C (motor)** yang masih berlaku.
6. **Efek Sistem:** Status invoice & seluruh `rental_items` berubah menjadi `active`, dan status kendaraan pada tabel `vehicles` berubah menjadi `rented`.

---

## 8. Pembatalan Pesanan & Pengembalian Dana (Refund DP)

| Skenario Pembatalan | Status Invoice Awal | Alur | Ketentuan DP |
|---|---|---|---|
| **Batal langsung oleh Customer** | `pending` | Customer klik batal (`PUT /rentals/{id}/cancel`) | Tanpa biaya / tidak ada DP terverifikasi (`dp_refund_status = none`) |
| **Ajuan Batal oleh Customer (`>= 24 jam` sebelum `start_date` paling awal)** | `approved` | Customer isi alasan (min 10 karakter), centang persetujuan, & **wajib isi data rekening** (nama bank, no rekening, atas nama) → Admin tinjau | Jika **disetujui**: berhak **Refund 50% DP** (`dp_refund_status = pending`). Tahap 2: Admin transfer & unggah bukti transfer → `refunded`. Jika **ditolak** (wajib alasan min 5 karakter): pesanan tetap berjalan. |
| **Ajuan Batal oleh Customer (`< 24 jam` sebelum `start_date` paling awal)** | `approved` | Customer isi alasan (min 10 karakter) & centang persetujuan hangus DP → Admin tinjau | Jika **disetujui**: **DP hangus 100%** (`dp_refund_status = forfeited`). Jika **ditolak**: pesanan tetap berjalan. |
| **Pembatalan Paksa oleh Admin (*Force Cancel*)** | `pending` atau `approved` | Admin isi alasan (min 5 karakter) pada `force-cancel` (mis. transaksi tidak sah) | **0% Refund** (DP terverifikasi hangus 100%, pembayaran pending otomatis ditolak) |
| **Setelah Serah Terima** | `active` / `completed` | **Tidak dapat dibatalkan** | Harus diselesaikan melalui alur pengembalian unit |

- Pada setiap pembatalan yang berhasil (`status = cancelled`), jadwal kendaraan **langsung dibebaskan** sehingga dapat dipesan kembali oleh pelanggan lain.

---

## 9. Pengembalian Armada, Pelunasan 70%, dan Kalkulasi Denda

### A. Pengembalian Parsial & Penuh
- Untuk invoice multi-item, unit dapat dikembalikan **satu per satu (parsial)** sesuai jadwal masing-masing.
- Admin bebas menginput jam pengembalian aktual meskipun di luar `07:00–21:00 WITA` (misalnya penyewa terlambat mengembalikan pada malam hari).

### B. Aturan Pelunasan Sisa Sewa (70%)
- Customer **tidak bisa** mengajukan pelunasan online saat pesanan masih `approved` atau `active` (diblokir di `PaymentController`).
- **Pelunasan wajib dilakukan di lokasi saat pengembalian armada** bersama perhitungan denda (jika ada), melalui metode `cash`, `transfer`, atau `qris` yang langsung dicatat `verified` oleh admin.
- Pada pengembalian parsial (masih ada unit aktif lain), pelunasan sisa tagihan bersifat opsional; namun pada **pengembalian unit terakhir**, pelunasan seluruh sisa tagihan pokok **wajib ditagihkan**.

### C. Rumus Denda Keterlambatan & Kerusakan
Dihitung dari selisih waktu kembali aktual terhadap batas akhir bebas denda (`effective_end_date`):

1. **Tepat Waktu / Dalam Toleransi (`<= 15 menit`):**
   - Keterlambatan `0 – 15 menit` = **Rp 0 (bebas denda)**.
2. **Pembulatan Jam Keterlambatan (`>= 16 menit`):**
   - $\text{late\_hours} = \lceil \text{selisih\_menit} / 60 \rceil$ (contoh: telat 16 menit → 1 jam; telat 65 menit → 2 jam).
3. **Tier 1 — Telat `1 s.d. 6 jam`:**
   - $\text{late\_fine} = 10\% \times \text{daily\_rate} \times \text{late\_hours}$
4. **Tier 2 — Telat `> 6 jam`:**
   - $\text{late\_days} = \lceil \text{late\_hours} / 24 \rceil$
   - $\text{late\_fine} = \text{late\_days} \times \text{daily\_rate}$
5. **Denda Kerusakan (`damage_fine`):**
   - Diinput oleh admin berdasarkan inspeksi fisik (baret, penyok, kehilangan kelengkapan, atau biaya salon Rp 250.000 jika merokok di kabin) beserta catatan (`damage_notes`).
6. **Total Tagihan Saat Pengembalian:**
   - $\text{total\_payment\_due} = \text{sisa\_pelunasan\_sewa} + \text{late\_fine} + \text{damage\_fine}$
   - Jika ada tagihan (`> 0`), admin wajib mencentang konfirmasi penerimaan pembayaran sebelum menyelesaikan pengembalian.

### D. Efek Setelah Pengembalian
1. Status `rental_item` berubah menjadi `returned`.
2. Status kendaraan pada `vehicles` otomatis masuk ke **`inspection` (*Menunggu Konfirmasi*)** dengan `ready_at = now + 24 jam`.
   - Admin dapat segera mengonfirmasi unit menjadi **`available`** (*Siap Disewa*) atau **`maintenance`** (*Perlu Perbaikan*).
   - Jika tidak dikonfirmasi selama **24 jam**, scheduler (`vehicles:release-inspections`) otomatis mengubah status unit kembali ke **`available`**.
3. Jika **seluruh unit** dalam invoice sudah berstatus `returned`, maka status invoice (`rentals.status`) otomatis berubah menjadi **`completed`**.

---

## 10. Aturan Ulasan & Rating Bintang

1. **Wajib Akun:** Hanya pengguna yang sudah login (`auth:sanctum`) yang bisa mengirim ulasan (`POST /api/reviews`).
2. **Nilai Rating:** Skala bintang `1 – 5` + komentar opsional.
3. **Penyewa Terverifikasi (*Verified Renter*):** Jika akun user memiliki item sewa berstatus `active` atau `returned` pada kendaraan tersebut yang belum diulas, sistem otomatis menautkan ulasan ke `rental_item_id` sehingga muncul lencana **Penyewa Terverifikasi**.
4. **Edit & Hapus:**
   - Mengirim ulasan lagi untuk item/kendaraan yang sama akan **memperbarui** ulasan yang sudah ada (bukan duplikat).
   - User hanya boleh menghapus ulasannya sendiri; **Admin** berhak menghapus ulasan mana pun.

---

## 11. Contekan Cepat Seluruh Status di Database

| Tabel | Daftar Status | Keterangan Singkat |
|---|---|---|
| `vehicles.status` | `available`, `rented`, `inspection`, `maintenance` | Kondisi fisik unit di pool/jalan |
| `rentals.status` | `pending`, `approved`, `active`, `completed`, `cancelled` | Siklus hidup utama 1 invoice |
| `rentals.cancellation_status` | `null`, `requested`, `approved`, `rejected`, `admin_cancelled` | Status alur pengajuan pembatalan |
| `rentals.dp_refund_status` | `none`, `pending`, `refunded`, `forfeited` | Status pengembalian 50% DP |
| `rental_items.status` | `pending`, `active`, `returned` | Status per unit kendaraan di dalam invoice |
| `payments.payment_type` | `dp`, `settlement`, `fine` | Jenis transaksi pembayaran |
| `payments.status` | `pending`, `verified`, `rejected` | Status verifikasi pembayaran oleh admin |
