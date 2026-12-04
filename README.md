# 🚗 Panduan Tugas Besar: Sistem Manajemen Rental Aset & Kendaraan

**Mata Kuliah:** Pemrograman Internet (26STIE05X020)  
**Program Studi:** Sarjana Teknologi Informasi, Fakultas Teknik, Universitas Udayana  
**Semester / Bobot:** Ganjil / 3 SKS  
**Fase Kickoff:** Minggu ke-7 (Pertemuan 7)  
tes

---

## 📌 1. Deskripsi Umum Proyek

Tugas Besar kelompok ini dirancang sebagai proyek aplikasi web _full-stack_ berstandar industri dengan arsitektur terpisah (_Decoupled Architecture_). Setiap kelompok akan membangun **Sistem Manajemen Rental Aset / Kendaraan** yang mengimplementasikan konsep transaksi komersial modern:

1. **Arsitektur Transaksi Master-Detail (Multi-Item Cart):** Pelanggan dapat menyewa lebih dari satu unit kendaraan/aset sekaligus dalam satu kali proses checkout (1 invoice induk dengan rincian unit yang fleksibel).
2. **Validasi Anti-Overlapping per Unit:** Pencegahan bentrok jadwal pemakaian armada secara dinamis di level database.
3. **Pengembalian Parsial (_Partial Return_) & Denda:** Armada yang disewa dapat dikembalikan secara bertahap dengan kalkulasi denda keterlambatan dan catatan kondisi fisik per unit.
4. **Decoupled Architecture:** Frontend berbasis **React (Vite + Tailwind CSS)** dan Backend berbasis **Laravel REST API (Sanctum Authentication)**.

---

## 👥 2. Ketentuan Kelompok & Manajemen Repositori

1. **Komposisi Kelompok:**
   - Setiap kelompok beranggotakan **maksimal 3 orang mahasiswa**.
   - Kelompok menunjuk **1 orang sebagai Project Lead (Ketua Kelompok)**.
2. **Kebijakan Repositori Monorepo:**
   - **Saya buatkan 1 repositori GitHub resmi** untuk setiap kelompok.
   - Saya bertindak sebagai pemilik (_Owner_) repositori dan mengundang (_invite_) seluruh anggota kelompok sebagai kolaborator (_Collaborator_).
   - **Audit Komit Individu:** Setiap anggota wajib berkontribusi aktif melalui komit dan _Pull Request_ (PR) mandiri sesuai pembagian tugas.
3. **Struktur Folder Monorepo:**
   ```text
   📁 rental-kelompok-xx/
   ├── 📁 backend/          # Aplikasi Laravel REST API (Port 8000)
   ├── 📁 frontend/         # Aplikasi React SPA + Vite (Port 5173)
   ├── 📁 docs/             # Diagram ERD, Skema Database, & Postman Collection
   └── 📄 README.md         # Dokumentasi instalasi, env, dan instruksi lokal
   ```

---

## 🚀 3. Panduan Instalasi & Menjalankan Aplikasi (Lokal)

Adik-adik dapat memilih salah satu dari dua cara berikut untuk menjalankan lingkungan pengembangan di komputer lokal masing-masing:

### 🐳 Opsi A: Menggunakan Docker Compose (Sangat Direkomendasikan)

> **Keuntungan:** Adik-adik tidak perlu menginstal PHP, Composer, Node.js, atau MySQL secara manual di laptop. Seluruh dependensi dan database sudah terisolasi dan seragam bagi seluruh anggota kelompok.

1. **Clone repositori resmi kelompok ke laptop Anda:**

   ```bash
   git clone <URL_REPOSITORI_GITHUB_ANDA>
   cd <NAMA_FOLDER_REPOSITORI>
   ```

2. **Siapkan berkas Environment (`.env`) Backend:**
   Salin file `.env.example` menjadi `.env` di folder `backend/`:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Pastikan konfigurasi database di file `backend/.env` telah disesuaikan dengan service database container:

   ```env
   DB_CONNECTION=mysql
   DB_HOST=database
   DB_PORT=3306
   DB_DATABASE=prognet_db
   DB_USERNAME=prognet_user
   DB_PASSWORD=secret
   ```

3. **Jalankan seluruh container (Database MySQL, Backend Laravel, & Frontend React):**

   ```bash
   docker compose up -d
   ```

4. **Pantau Instalasi Dependensi Backend (Pertama Kali Saja):**
   Saat pertama kali dijalankan, container backend sedang mengunduh dependensi Composer (sekitar 110 packages) di latar belakang. Pantau proses instalasinya dengan:

   ```bash
   docker compose logs -f backend
   ```

   > Tunggu hingga proses unduhan selesai dan muncul baris teks **`INFO  Server running on [http://0.0.0.0:8000]`**.  
   > Setelah teks tersebut muncul, tekan **`Ctrl + C`** untuk keluar dari tampilan log.

5. **Jalankan Migrasi Database:**
   Setelah backend siap, jalankan migrasi dan seeder awal database:

   ```bash
   docker compose exec backend php artisan migrate --seed
   ```

6. **Akses aplikasi melalui browser:**
   - **Frontend React (Vite):** [http://localhost:5173](http://localhost:5173)
   - **Backend Laravel REST API:** [http://localhost:8000](http://localhost:8000)
   - **Database MySQL:** `localhost:3306` (`user: prognet_user`, `password: secret`, `db: prognet_db`)

7. **Perintah Praktis Docker Lainnya:**
   - Melihat log semua container: `docker compose logs -f`
   - Menghentikan container: `docker compose down`
   - Menjalankan perintah artisan: `docker compose exec backend php artisan <perintah>`
   - Menginstal package composer baru: `docker compose exec backend composer require <nama/package>`
   - Menginstal package npm baru: `docker compose exec frontend npm install <nama-package>`

---

### 💻 Opsi B: Menjalankan Secara Manual (Tanpa Docker)

Jika adik-adik memilih menjalankan aplikasi langsung di sistem operasi host:

1. **Setup Backend (Laravel):**
   - Masuk ke folder backend dan salin file environment:
     ```bash
     cd backend
     cp .env.example .env
     ```
   - Install dependensi composer:
     ```bash
     composer install
     ```
   - Generate `APP_KEY`:
     ```bash
     php artisan key:generate
     ```
   - **Konfigurasi Database di `backend/.env`:**
     - _Jika menggunakan SQLite (Paling Praktis):_
       ```env
       DB_CONNECTION=sqlite
       ```
       Lalu buat file databasenya: `touch database/database.sqlite`
     - _Jika menggunakan MySQL Lokal:_
       ```env
       DB_CONNECTION=mysql
       DB_HOST=127.0.0.1
       DB_PORT=3306
       DB_DATABASE=prognet_db
       DB_USERNAME=root
       DB_PASSWORD=
       ```
   - Jalankan migrasi dan server:
     ```bash
     php artisan migrate --seed
     php artisan serve # Berjalan di http://localhost:8000
     ```

2. **Setup Frontend (React Vite):**
   ```bash
   cd ../frontend
   npm install
   npm run dev # Berjalan di http://localhost:5173
   ```

### 🚀 Opsi C: Menjalankan Mode Produksi (`docker-compose.prod.yml`)

Mode produksi menggunakan `frontend/Dockerfile.prod` (build statis React + Nginx reverse proxy satu origin), `backend/Dockerfile.prod` (PHP-FPM `www-data`, OPcache produksi, tanpa bind mount), service `scheduler`, serta MySQL internal tanpa mengekspos port `3306` ke host.

1. **Siapkan file environment produksi:**
   ```bash
   cp backend/.env.production.example backend/.env.production
   ```
   Isi seluruh nilai bertanda `WAJIB DIISI` (`APP_KEY`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`).

2. **Build dan jalankan stack produksi:**
   ```bash
   docker compose --env-file backend/.env.production -f docker-compose.prod.yml up -d --build
   ```
3. **Jalankan migrasi & seeder admin produksi secara manual (sekali saat deploy awal):**
   ```bash
   docker compose --env-file backend/.env.production -f docker-compose.prod.yml exec backend php artisan migrate --force
   docker compose --env-file backend/.env.production -f docker-compose.prod.yml exec backend php artisan db:seed --force
   ```
   *(Disarankan memasang reverse proxy TLS/HTTPS seperti Nginx host, Caddy, atau Cloudflare di depan port frontend.)*

---

### 🔒 Catatan Deployment Produksi (`APP_ENV=production`)

> [!WARNING]
> **DILARANG keras menggunakan kredensial demo (`admin@rental.com` / `password`) di lingkungan produksi!**

Saat menjalankan `php artisan migrate --seed` (atau `php artisan db:seed`) dengan `APP_ENV=production`:
- Seeder demo (data kendaraan, rental, ulasan, dan akun demo) **otomatis tidak dijalankan**.
- Hanya akun admin produksi yang akan dibuat/diperbarui berdasarkan environment variable berikut di file environment (`backend/.env`, atau `backend/.env.production` bila memakai Opsi C):
  ```env
  ADMIN_EMAIL=admin@domain-anda.com
  ADMIN_NAME="Administrator"
  ADMIN_PASSWORD=minimal-12-karakter-kuat
  ```
- Jika `ADMIN_EMAIL` kosong/tidak valid atau `ADMIN_PASSWORD` kurang dari 12 karakter, proses seeding akan **dibatalkan** dengan error. Jangan pernah menaruh kredensial produksi nyata ke repositori Git.

---

## 🌿 4. Panduan Git Workflow & Standar Pull Request Mahasiswa (WAJIB DITAATI)

> [!CAUTION]
> **ATURAN EMAS KOLABORASI KELOMPOK:**
> Adik-adik mahasiswa **DILARANG KERAS** melakukan `git commit` dan `git push` langsung ke branch `main`!  
> Semua penambahan fitur, perbaikan bug, atau tugas individu **WAJIB** dikerjakan pada branch terpisah dan digabungkan ke `main` hanya melalui mekanisme **Pull Request (PR)** di GitHub resmi.

```mermaid
gitGraph
   commit id: "Initial Commit"
   branch feat/armada-crud
   checkout feat/armada-crud
   commit id: "add vehicle migration"
   commit id: "add vehicle controller"
   checkout main
   merge feat/armada-crud id: "Merge PR #1"
   branch feat/frontend-cart
   checkout feat/frontend-cart
   commit id: "setup cart state"
   checkout main
   merge feat/frontend-cart id: "Merge PR #2"
```

### 📋 Alur Langkah Pengerjaan Tugas & Fitur (Step-by-Step):

#### 1. Pastikan Branch `main` Lokal Selalu Terkini

Sebelum mulai mengerjakan fitur/tugas, selalu sinkronkan branch `main` di komputer lokal:

```bash
git checkout main
git pull origin main
```

#### 2. Buat Branch Baru Sesuai Pembagian Peran Masing-Masing

Beri nama branch yang deskriptif dan mencerminkan tugas yang dikerjakan:

- Format: `feat/<nama-fitur>` atau `fix/<nama-perbaikan>`

```bash
# Contoh untuk Mahasiswa Anggota 1:
git checkout -b feat/master-armada-migration

# Contoh untuk Mahasiswa Anggota 2:
git checkout -b feat/api-checkout-rental

# Contoh untuk Mahasiswa Anggota 3:
git checkout -b feat/katalog-react-tailwind
```

#### 3. Kerjakan Kode & Lakukan Commit Mandiri

- Kerjakan kode Anda di folder `backend/` atau `frontend/` sesuai peran.
- Lakukan commit mandiri secara berkala dengan pesan komit yang profesional dan jelas (ini akan menjadi rekam jejak penilaian individu):

```bash
git add .
git commit -m "feat: implementasi endpoint CRUD kendaraan dan seeder armada"
```

#### 4. Push Branch ke GitHub Resmi Kelompok

Kirim branch pekerjaan Anda ke repositori GitHub:

```bash
git push -u origin <nama-branch-anda>
```

#### 5. Buka Pull Request (PR) di GitHub

1. Buka repositori kelompok Anda di GitHub.
2. Klik tombol **"Compare & pull request"** untuk branch yang baru saja Anda push.
3. Pastikan target branch mengarah ke **`base: main`** $\leftarrow$ **`compare: <nama-branch-anda>`**.
4. Berikan judul yang jelas serta deskripsi ringkas mengenai apa yang Anda selesaikan.
5. Klik **Create pull request**.

#### 6. Verifikasi Otomatis oleh CI Runner

- Setiap PR yang dibuat akan otomatis diuji oleh **GitHub Actions Runner**.
- Runner akan memvalidasi unit test backend Laravel (`php artisan test`) dan proses build frontend React (`npm run build`).
- Pastikan seluruh pemeriksaan berstatus hijau (**🟢 All checks have passed**).

#### 7. Peer Review & Penggabungan Kode (Merge PR)

- Rekan sekelompok atau Project Lead meninjau perubahan kode (_peer code review_).
- Setelah disetujui dan status CI hijau, klik tombol **"Merge pull request"** $\rightarrow$ **"Confirm merge"**.
- Kode hasil pengerjaan Anda resmi menyatu ke branch utama (`main`).

#### 8. Sinkronisasi Ulang di Komputer Lokal

Setelah PR berhasil di-merge, seluruh anggota kelompok harus kembali ke branch `main` di komputer lokal dan menarik perubahan terbaru:

```bash
git checkout main
git pull origin main
```

_(Branch lokal yang telah selesai dapat dibersihkan menggunakan perintah `git branch -d <nama-branch-anda>`)_.

---

## 🛠️ 5. Pembagian Peran Tim (3 Mahasiswa)

| Peran                                           | Tanggung Jawab Utama                                                                                                                                                                                                                                                         | Deliverables                                                             |
| :---------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **Anggota 1**<br>_(Backend DB & Reviews)_       | • Perancangan & pemeliharaan Migrations 9 tabel.<br>• Pembuatan Database Seeders (armada, kategori, ulasan awal).<br>• CRUD Master Data Kategori & Kendaraan.<br>• Modul Ulasan & Rating Bintang (`reviews`).                                                                | Migrasi tabel normal, Seeder 15+ armada, API CRUD Armada & Review.       |
| **Anggota 2**<br>_(Backend Logic & Payments)_   | • Setup Autentikasi Stateless (Laravel Sanctum).<br>• Endpoint Checkout Keranjang (`POST /api/rentals` via `DB::transaction`).<br>• Looping validasi ketersediaan tanggal (_anti-overlapping_).<br>• Modul Pembayaran DP/Pelunasan, Verifikasi Admin, & Partial Return.      | Logic transaksi checkout, verifikasi bukti bayar, & kalkulasi denda.     |
| **Anggota 3**<br>_(Frontend React & Client UX)_ | • Setup React + Vite, Tailwind CSS, & React Router.<br>• Sentralisasi Axios API Client & Axios Interceptors.<br>• Katalog Armada responsif, filter kategori, & state Keranjang Belanja (_Cart_).<br>• Form checkout invoice, modal upload bukti transfer, & dashboard admin. | Antarmuka interaktif responsif, datepicker, form validasi, & admin view. |

---

## 🗄️ 6. Spesifikasi Skema Database (9 Tabel Relasional)

```mermaid
erDiagram
    users ||--o{ rentals : "melakukan (user_id)"
    users ||--o{ reviews : "menulis (user_id)"
    categories ||--o{ vehicles : "mengelompokkan (category_id)"
    vehicles ||--o{ rental_items : "disewa sebagai (vehicle_id)"
    vehicles ||--o{ reviews : "diulas di (vehicle_id)"
    rentals ||--|{ rental_items : "memiliki rincian (rental_id)"
    rentals ||--o{ payments : "memiliki mutasi (rental_id)"
    rental_items ||--o{ rental_addons : "dilengkapi (rental_item_id)"
    rental_items ||--o| returns : "dikembalikan di (rental_item_id)"
    rental_items ||--o| reviews : "diberi rating di (rental_item_id)"
```

### Kamus Data & Contoh Data Terhubung:

1. **`users` (Akun & Otoritas):**
   - Kolom: `id`, `name`, `email`, `password`, `role` (`'admin' | 'customer'`), `phone`, `id_card_number`, `timestamps`.
   - _Contoh Data:_ `id: 2`, `name: "Budi Santoso"`, `email: "budi@gmail.com"`, `role: 'customer'`, `phone: "081234567890"`. _(Admin: id 1)_.
2. **`categories` (Klasifikasi Kendaraan):**
   - Kolom: `id`, `name`, `slug`, `description`, `timestamps`.
   - _Contoh Data:_ `id: 1`, `name: "Multi-Purpose Vehicle (MPV)"`, `slug: "mpv-keluarga"`.
3. **`vehicles` (Master Armada):**
   - Kolom: `id`, `category_id`, `name`, `license_plate`, `daily_rate`, `status` (`'available' | 'rented' | 'maintenance'`), `image_url`, `timestamps`.
   - _Contoh Data:_ `id: 10`, `category_id: 1`, `name: "Toyota All New Avanza"`, `license_plate: "DK 1420 AB"`, `daily_rate: 350000.00`, `status: 'available'`.
4. **`rentals` (Header Invoice Booking):**
   - Kolom: `id`, `booking_code`, `user_id`, `grand_total`, `status` (`'pending' | 'approved' | 'active' | 'completed' | 'cancelled'`), `notes`, `timestamps`.
   - _Contoh Data:_ `id: 501`, `booking_code: "INV-202610-001"`, `user_id: 2`, `grand_total: 2000000.00`, `status: 'active'`.
5. **`rental_items` (Detail Baris Unit Sewa):**
   - Kolom: `id`, `rental_id`, `vehicle_id`, `start_date`, `end_date`, `total_days`, `subtotal`, `status` (`'pending' | 'active' | 'returned'`), `timestamps`.
   - _Contoh Data:_ `id: 101`, `rental_id: 501`, `vehicle_id: 10`, `start_date: "2026-10-05"`, `end_date: "2026-10-08"`, `total_days: 3`, `subtotal: 1500000.00`, `status: 'returned'`. _(Item kedua: id 102, Motor Vario, subtotal 500k)_.
6. **`rental_addons` (Layanan Tambahan per Unit):**
   - Kolom: `id`, `rental_item_id`, `addon_name`, `price`, `timestamps`.
   - _Contoh Data:_ `id: 1`, `rental_item_id: 101`, `addon_name: "Jasa Driver Profesional"`, `price: 450000.00` _(3 hari x 150k)_.
7. **`payments` (Mutasi Finansial):**
   - Kolom: `id`, `rental_id`, `payment_type` (`'dp' | 'settlement' | 'fine'`), `payment_method` (`'transfer' | 'qris' | 'cash'`), `amount`, `payment_proof`, `status` (`'pending' | 'verified' | 'rejected'`), `verified_by`, `timestamps`.
   - _Contoh Data:_ `id: 901`, `rental_id: 501`, `payment_type: 'dp'`, `amount: 600000.00` _(DP 30%)_, `status: 'verified'`, `verified_by: 1`.
8. **`returns` (Pencatatan Pengembalian Fisik & Denda):**
   - Kolom: `id`, `rental_item_id`, `return_date`, `late_days`, `fine_amount`, `damage_notes`, `timestamps`.
   - _Contoh Data:_ `id: 701`, `rental_item_id: 101`, `return_date: "2026-10-09"`, `late_days: 1`, `fine_amount: 350000.00`, `damage_notes: "BBM full, lecet minor bumper kiri"`.
9. **`reviews` (Ulasan & Rating per Unit):**
   - Kolom: `id`, `rental_item_id`, `user_id`, `vehicle_id`, `rating` (1–5), `comment`, `timestamps`.
   - _Contoh Data:_ `id: 1`, `rental_item_id: 101`, `user_id: 2`, `vehicle_id: 10`, `rating: 5`, `comment: "Mobil bersih, AC dingin, driver sangat ramah!"`.

---

## 🔄 7. Alur Lifecycle & Logika Bisnis Kritis

### A. Siklus Transaksi Master-Detail & Partial Return

```mermaid
stateDiagram-v2
    [*] --> Pending : Customer Checkout Keranjang (Invoice & Items terbentuk)
    Pending --> Approved : Admin Verifikasi Bukti Pembayaran DP
    Approved --> Active : Serah Terima Unit Kendaraan ke Pelanggan
    Active --> Active : Unit A Dikembalikan Duluan (Item A: returned, Mobil A: available)
    Active --> Completed : Seluruh Unit Telah Dikembalikan (Item B: returned)
    Completed --> [*]
```

### B. Validasi Ketersediaan (Anti-Overlapping)

Backend Laravel **wajib** melakukan validasi tumpang-tindih tanggal pada setiap unit kendaraan yang dipesan di dalam array keranjang sewa:

```php
foreach ($request->items as $item) {
    $bentrok = RentalItem::where('vehicle_id', $item['vehicle_id'])
        ->whereNotIn('status', ['cancelled', 'returned'])
        ->where(function ($q) use ($item) {
            $q->whereBetween('start_date', [$item['start_date'], $item['end_date']])
              ->orWhereBetween('end_date', [$item['start_date'], $item['end_date']]);
        })->exists();

    if ($bentrok) {
        return response()->json([
            'message' => "Kendaraan #{$item['vehicle_id']} tidak tersedia pada rentang tanggal tersebut!"
        ], 422);
    }
}
```

---

## 🌐 8. Matriks Kontrak REST API

### Modul Publik & Pelanggan (_Customer_)

| Method | Endpoint                          | Keterangan & Akses                                                           |
| :----- | :-------------------------------- | :--------------------------------------------------------------------------- |
| `POST` | `/api/register`                   | Registrasi pelanggan baru (Publik)                                           |
| `POST` | `/api/login`                      | Login & penerbitan Bearer Token Sanctum (Publik)                             |
| `GET`  | `/api/me`                         | Mengambil data akun user login (Auth: Sanctum)                               |
| `POST` | `/api/logout`                     | Revoke token aktif pengguna (Auth: Sanctum)                                  |
| `GET`  | `/api/categories`                 | Mengambil daftar kategori kendaraan (Publik)                                 |
| `GET`  | `/api/vehicles`                   | Katalog armada publik (filter kategori, rating, & search)                    |
| `GET`  | `/api/vehicles/{id}`              | Detail armada dan ulasan bintang (Publik)                                    |
| `GET`  | `/api/vehicles/{id}/booked-dates` | Rentang tanggal unit terbooking untuk kalender/datepicker                    |
| `POST` | `/api/rentals`                    | **Checkout Keranjang:** Buat invoice `rentals` & baris `rental_items` (Auth) |
| `GET`  | `/api/rentals`                    | Daftar riwayat transaksi sewa milik pelanggan login                          |
| `GET`  | `/api/rentals/{id}`               | Detail invoice sewa, status unit, & log pembayaran                           |
| `PUT`  | `/api/rentals/{id}/cancel`        | Batalkan sewa jika status masih `pending`                                    |
| `POST` | `/api/payments`                   | Submit bukti transfer DP atau pelunasan sewa                                 |
| `POST` | `/api/reviews`                    | Kirim rating 1–5 & testimoni per `rental_item_id`                            |

### Modul Pengelola (_Admin_)

| Method   | Endpoint                           | Keterangan & Akses                                                          |
| :------- | :--------------------------------- | :-------------------------------------------------------------------------- |
| `POST`   | `/api/admin/vehicles`              | Tambah unit armada baru beserta berkas foto                                 |
| `PUT`    | `/api/admin/vehicles/{id}`         | Ubah tarif harian, info, atau status (_maintenance_)                        |
| `DELETE` | `/api/admin/vehicles/{id}`         | Hapus unit armada (soft delete)                                             |
| `GET`    | `/api/admin/payments`              | Daftar antrean bukti pembayaran yang butuh verifikasi                       |
| `PUT`    | `/api/admin/payments/{id}/verify`  | Verifikasi DP/Pelunasan $\rightarrow$ status invoice berubah                |
| `PUT`    | `/api/admin/payments/{id}/reject`  | Tolak bukti pembayaran disertai alasan                                      |
| `PUT`    | `/api/admin/rentals/{id}/handover` | Serah terima armada $\rightarrow$ status transaksi menjadi `active`         |
| `POST`   | `/api/admin/returns`               | **Partial Return:** Catat unit kembali, denda telat/rusak, unit `available` |
| `GET`    | `/api/admin/returns`               | Laporan rekapan pengembalian & denda fisik                                  |

---

## 📅 9. Roadmap Pengerjaan Proyek

| Fase Waktu             | Target Capaian (Deliverables)                                                                                                                                                   | Output Verifikasi                                                                                            |
| :--------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------- |
| **Minggu 7 (Kickoff)** | **Kickoff Proyek:** Pembentukan kelompok (maks 3 orang), kumpul akun GitHub (masing-masing anggota), perancangan ERD 9 tabel master-detail, migrasi DB, seeder, & Auth Sanctum. | Daftar akun GitHub & draf ERD 9 tabel dikumpulkan; Repositori aktif & API Auth/Master Data diuji di Postman. |
| **Minggu 8 – 9**       | Penyelesaian API Checkout Keranjang (`DB::transaction` & validasi anti-overlap), API Payments, serta Setup Awal Frontend React (Katalog Tailwind & Client Routing).             | Endpoint cart checkout & auth terintegrasi; mockup katalog armada aktif di React.                            |
| **Minggu 10 – 11**     | Pembangunan Frontend React: Manajemen State Keranjang Sewa (_Cart_), pemilihan rentang tanggal & add-on per unit, form checkout invoice, & upload bukti DP.                     | Alur checkout multi-item dari React berhasil tersimpan ke database Laravel.                                  |
| **Minggu 12 – 14**     | Integrasi alur verifikasi pembayaran admin, checklist serah terima & _partial return_ armada per unit, kalkulasi denda telat/lecet, serta fitur ulasan bintang (_reviews_).     | Alur bisnis rental Master-Detail berjalan 100% _end-to-end_ tanpa bug.                                       |
| **Minggu 15 – 16**     | Final Testing, pembersihan bug, dokumentasi API, deployment online (opsional nilai bonus), & **Demo Presentasi Final di Kelas**.                                                | Live Demo produk sistem rental.                                                                              |

---

## ⚖️ 10. Rubrik Penilaian Proyek

| Komponen Penilaian           |  Bobot  | Kriteria Evaluasi Utama                                                                                                               |
| :--------------------------- | :-----: | :------------------------------------------------------------------------------------------------------------------------------------ |
| **1. Database & Eloquent**   | **25%** | Skema normal 9 tabel berelasi (Master-Detail rentals & items, addons, payments, returns, reviews), migration rapi, seeders realistis. |
| **2. Backend API & Logic**   | **25%** | Validasi anti-overlap per unit di array cart, DB transaction checkout, FormRequest 422, Sanctum Auth, role access.                    |
| **3. Frontend React & UX**   | **25%** | State keranjang belanja (cart state), Tailwind responsif, rating bintang, partial return checklist di admin.                          |
| **4. Kompleksitas Bisnis**   | **15%** | Multi-item booking 1 invoice, partial return lifecycle, kalkulasi denda telat/rusak, ulasan per unit armada.                          |
| **5. Kolaborasi Git & Docs** | **10%** | Keaktifan commit 3 anggota di repo resmi ini, kejelasan README, dan dokumentasi API.                                                  |

### ⭐ Poin Bonus Tambahan (Nilai Plus):

- **Live Deployment:** Aplikasi terpasang online (misal: Frontend di Vercel/Netlify, Backend & Database di Cloud/VPS).
- **Ekspor Invoice PDF:** Tombol cetak nota/invoice sewa multi-item ke format PDF.
- **Notifikasi Email:** Pengiriman notifikasi persetujuan sewa ke email penyewa via Laravel Queue.

---

## 📋 11. Action Items Minggu 7 (Hari Ini di Kelas)

1. **Bentuk Kelompok:** Duduk bersama anggota tim (maksimal 3 orang).
2. **Bagi Peran 3 Anggota:** Tentukan peran Backend DB Master Data & Reviews, Backend Logic Cart Checkout & Payments, dan Frontend React Cart & Integration.
3. **Draf Skema Database (ERD):** Rancang 9 tabel Master-Detail (Users, Categories, Vehicles, Rentals, Rental Items, Rental Addons, Payments, Returns, Reviews) di `dbdiagram.io`.
4. **Pengumpulan Akun GitHub:** Kumpulkan username GitHub masing-masing anggota. Saya akan membuatkan repositori resmi dan menambahkan anggota sebagai kolaborator.
5. **Pengumpulan Tugas ke LMS:**
   > **Pengumpulan tugas hari ini ke LMS, cukup 1 kelompok pengumpulan diwakili oleh ketua kelompok saja.**
