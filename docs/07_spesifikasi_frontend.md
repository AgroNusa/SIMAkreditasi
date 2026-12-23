# Spesifikasi Teknis Frontend — SIM Akreditasi LAM INFOKOM

**Nama Aplikasi:** SIM Akreditasi  
**Unit Pengguna:** Program Studi Teknik Informatika  
**Versi Dokumen:** 1.0 (Baseline MVP)  
**Basis Referensi:** Dokumen Inisiasi Proyek, Software Requirements Specification (SRS), Audit SRS, dan Prototipe Google Stitch  

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Dokumen ini menetapkan spesifikasi teknis frontend sebagai acuan tunggal dalam pembangunan kerangka aplikasi web **SIM Akreditasi** menggunakan **React + Vite**. Spesifikasi ini memastikan seluruh modul antarmuka, navigasi, kontrol akses berbasis peran, komponen reusable, pengelolaan state, penanganan error, serta persiapan integrasi backend tersusun secara modular, aman, konsisten dengan desain Google Stitch, dan selaras dengan kebutuhan MVP.

### 1.2 Ruang Lingkup Fungsional (MVP)
Frontend SIM Akreditasi mendukung sembilan kapabilitas inti internal Program Studi Teknik Informatika:
1. Pengelolaan instrumen akreditasi LAM INFOKOM.
2. Pengelolaan kriteria, indikator, dan kebutuhan dokumen pendukung.
3. Pengelolaan repositori dokumen akreditasi beserta metadata wajib.
4. Pengunggahan dokumen pendukung yang terhubung ke kebutuhan dokumen yang valid.
5. Pemeriksaan awal dokumen (Tahap 1 oleh Tim Akreditasi).
6. Validasi akhir dan penguncian dokumen (Tahap 2 oleh Admin Prodi).
7. Pemantauan kelengkapan dokumen berdasarkan periode terpilih.
8. Penyusunan dan penyajian laporan progres kelengkapan akreditasi.
9. Penelusuran catatan aktivitas penting pengguna (*Audit Trail*).

### 1.3 Batasan Sistem & Penafian Resmi
> **Penting:** SIM Akreditasi adalah aplikasi manajemen internal Program Studi Teknik Informatika untuk persiapan dan tata kelola dokumen akreditasi. Aplikasi ini **bukan aplikasi resmi LAM INFOKOM**, **tidak melakukan penilaian atau penetapan peringkat akreditasi resmi LAM INFOKOM**, dan **tidak menggantikan proses asesmen resmi** pada portal lembaga akreditasi.

### 1.4 Entitas Standar yang Tidak Boleh Diubah
- **Lima Peran Pengguna:** `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff`, `Viewer/Pimpinan`.
- **Dua Belas Layar Utama:** `SCR-01` hingga `SCR-12`.
- **Lima Status Dokumen:** `Belum Tersedia`, `Menunggu Pemeriksaan`, `Perlu Revisi`, `Lulus Pemeriksaan Awal`, `Tervalidasi`.
- **Bahasa Antarmuka:** Seluruh teks antarmuka pengguna (label, menu, tombol, placeholder, validasi, notifikasi, dialog, dan pesan error) wajib menggunakan **Bahasa Indonesia**.

---

## 2. Arsitektur Frontend

### 2.1 Ringkasan Arsitektur
Frontend dirancang sebagai **Single Page Application (SPA)** berbasis **React (Functional Components & Hooks)** yang dibangun dengan **Vite (JavaScript ES Modules)**, distyling menggunakan **Tailwind CSS**, dinavigasikan melalui **React Router DOM**, dan dihosting pada **Cloudflare Pages**.

```text
[ Browser / UI (Pages & Reusable Components) ]
                     │
                     ▼
[ Routing & Access Guards (PublicRoute, ProtectedRoute, RoleGuard) ]
                     │
                     ▼
[ State Layer (AuthContext + Custom Hooks per Domain) ]
                     │
                     ▼
[ Service Layer (authService, documentService, validationService, dst.) ]
                     │
                     ▼
[ Supabase JS Client (src/lib/supabaseClient.js) ]
                     │
     ┌───────────────┼───────────────┐
     ▼               ▼               ▼
Supabase Auth   PostgreSQL + RLS  Supabase Storage + Policy
```

### 2.2 Prinsip Arsitektural
1. **Separation of Concerns:** Komponen halaman (`pages/`) hanya mengatur komposisi tampilan dan interaksi; logika pengambilan data dikelola melalui `hooks/` dan `services/`; aturan format/perhitungan ditempatkan di `utils/`.
2. **Modularitas & Zero Monolith:** File `App.jsx` hanya berfungsi sebagai titik masuk root untuk provider autentikasi, notifikasi global, dan pohon routing—tidak menampung kode halaman.
3. **Single Source of Truth Perhitungan:** Definisi perhitungan persentase kelengkapan (hanya dokumen `Tervalidasi` pada periode terpilih; dokumen `Perlu Revisi` atau lintas periode tidak dihitung valid) ditempatkan pada satu fungsi utilitas bersama yang dipakai oleh Dashboard (`SCR-02`), Monitoring (`SCR-10`), dan Laporan (`SCR-11`).
4. **Defense-in-Depth:** Pembatasan rute dan tombol di frontend berfungsi untuk pengalaman pengguna (*UX*), sedangkan penegakan keamanan akhir sepenuhnya bergantung pada **Supabase Row Level Security (RLS)** dan **Storage Policy**.

---

## 3. Struktur Folder

```text
src/
├── assets/                     # Aset statis lokal (logo prodi, ilustrasi ringan, ikon SVG khusus)
│   └── images/
├── components/                 # Komponen UI reusable yang dikelompokkan berdasarkan domain
│   ├── common/                 # Elemen dasar lintas halaman
│   │   ├── StatusBadge.jsx
│   │   ├── SearchInput.jsx
│   │   ├── FilterSelect.jsx
│   │   ├── FormModal.jsx
│   │   ├── ConfirmDialog.jsx
│   │   ├── Toast.jsx
│   │   ├── LoadingSpinner.jsx
│   │   ├── EmptyState.jsx
│   │   ├── ErrorState.jsx
│   │   └── ProgressBar.jsx
│   ├── layout/                 # Kerangka navigasi & tata letak aplikasi
│   │   ├── AppLayout.jsx
│   │   ├── Sidebar.jsx
│   │   ├── Topbar.jsx
│   │   ├── Breadcrumb.jsx
│   │   └── PageHeader.jsx
│   ├── forms/                  # Elemen form komposit & validasi field
│   ├── tables/                 # Komponen tabel standar
│   │   └── DataTable.jsx
│   ├── dashboard/              # Kartu metrik & ringkasan visual dashboard
│   │   └── KPICard.jsx
│   ├── documents/              # Komponen khusus berkas akreditasi
│   │   ├── DocumentUpload.jsx
│   │   └── DocumentPreview.jsx
│   └── validation/             # Komponen alur pemeriksaan & validasi dua tahap
│       └── ValidationTimeline.jsx
├── pages/                      # 12 layar utama (SCR-01 s.d. SCR-12) + halaman sistem
│   ├── LoginPage.jsx           # SCR-01
│   ├── DashboardPage.jsx       # SCR-02
│   ├── UserManagementPage.jsx  # SCR-03
│   ├── InstrumentManagementPage.jsx  # SCR-04
│   ├── CriteriaIndicatorPage.jsx     # SCR-05
│   ├── DocumentManagementPage.jsx    # SCR-06
│   ├── DocumentUploadPage.jsx        # SCR-07
│   ├── InitialReviewPage.jsx         # SCR-08
│   ├── FinalValidationPage.jsx       # SCR-09
│   ├── MonitoringPage.jsx            # SCR-10
│   ├── ReportPage.jsx                # SCR-11
│   ├── AuditTrailPage.jsx            # SCR-12
│   ├── UnauthorizedPage.jsx    # Halaman 403 Akses Ditolak
│   └── NotFoundPage.jsx        # Halaman 404 Tidak Ditemukan
├── routes/                     # Konfigurasi routing & pelindung rute
│   ├── AppRoutes.jsx
│   ├── PublicRoute.jsx
│   ├── ProtectedRoute.jsx
│   └── RoleGuard.jsx
├── hooks/                      # Custom hooks per domain fungsional
│   ├── useAuth.js
│   ├── useRole.js
│   ├── useDocuments.js
│   ├── useInstruments.js
│   ├── useDashboard.js
│   └── useReports.js
├── contexts/                   # React Context (terbatas pada sesi & autentikasi)
│   └── AuthContext.jsx
├── services/                   # Lapisan komunikasi data ke Supabase
│   ├── authService.js
│   ├── userService.js
│   ├── instrumentService.js
│   ├── documentService.js
│   ├── validationService.js
│   ├── monitoringService.js
│   ├── reportService.js
│   └── auditService.js
├── lib/                        # Inisialisasi pustaka pihak ketiga
│   └── supabaseClient.js
├── utils/                      # Fungsi pembantu murni (tanpa efek samping UI)
│   ├── completeness.js         # Rumus tunggal kelengkapan periode & kriteria
│   ├── validators.js           # Aturan validasi metadata, file, & form
│   ├── formatters.js           # Format tanggal WIB, ukuran file, persentase
│   └── errorMapper.js          # Pemetaan kode error Supabase ke Bahasa Indonesia
├── constants/                  # Konstanta domain terpusat
│   ├── roles.js                # 5 peran standar & matriks kewenangan UI
│   ├── documentStatus.js       # 5 status dokumen & aturan transisi status
│   ├── routes.js               # Konstanta path rute & konfigurasi menu sidebar
│   └── fileRules.js            # Format file & batas ukuran unggahan
├── styles/                     # Stylesheet global & token Tailwind
│   └── index.css
├── App.jsx                     # Root komposisi Provider + Router
└── main.jsx                    # Titik mount React ke DOM
```

---

## 4. Routing

Seluruh 12 layar utama dipetakan melalui **React Router DOM** dengan pola URL yang konsisten, semantik, dan terlindungi oleh guard autentikasi serta peran.

### 4.1 Tabel Pemetaan 12 Layar Utama

| Route | Page Component | Screen ID | Allowed Roles | Protected | Description |
| :--- | :--- | :--- | :--- | :---: | :--- |
| `/login` | `LoginPage` | `SCR-01` | Publik (pengguna belum login) | Tidak | Halaman autentikasi internal SIM Akreditasi. Pengguna yang sudah login diarahkan ke `/dashboard`. |
| `/dashboard` | `DashboardPage` | `SCR-02` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff`, `Viewer/Pimpinan` | Ya | Ringkasan progres kelengkapan akreditasi, KPI periode aktif, antrean tugas, dan aktivitas terbaru. |
| `/users` | `UserManagementPage` | `SCR-03` | `Super Admin` | Ya | Pengelolaan akun pengguna, penetapan/perubahan peran RBAC, dan aktivasi/nonaktivasi akun. |
| `/instruments` | `InstrumentManagementPage` | `SCR-04` | `Super Admin`, `Admin Prodi` | Ya | Pengelolaan daftar instrumen akreditasi LAM INFOKOM, versi, tahun, dan status aktif/arsip (aksi ubah utama pada Super Admin). |
| `/criteria` | `CriteriaIndicatorPage` | `SCR-05` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi` | Ya | Pengelolaan struktur kriteria, indikator, kebutuhan dokumen, dan penetapan PIC penanggung jawab. |
| `/documents` | `DocumentManagementPage` | `SCR-06` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff` | Ya | Repositori dokumen akreditasi, filter metadata, detail, dan pembaruan dokumen sesuai kewenangan (`Dosen/Staff` terbatas pada dokumen tugas sendiri). |
| `/documents/upload` | `DocumentUploadPage` | `SCR-07` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff` | Ya | Formulir unggah dokumen baru/revisi yang wajib terhubung ke kebutuhan dokumen valid dan metadata lengkap. |
| `/documents/review` | `InitialReviewPage` | `SCR-08` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi` | Ya | Antrean pemeriksaan awal (Tahap 1) untuk menandai dokumen `Lulus Pemeriksaan Awal` atau `Perlu Revisi`. |
| `/documents/validation` | `FinalValidationPage` | `SCR-09` | `Super Admin`, `Admin Prodi` | Ya | Antrean validasi akhir (Tahap 2) khusus dokumen `Lulus Pemeriksaan Awal` untuk disahkan dan dikunci menjadi `Tervalidasi` atau dikembalikan `Perlu Revisi`. |
| `/monitoring` | `MonitoringPage` | `SCR-10` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff`, `Viewer/Pimpinan` | Ya | Matriks pemantauan kelengkapan per kriteria/indikator/periode (`Dosen/Staff` melihat progres tugas sendiri; `Viewer/Pimpinan` hanya baca). |
| `/reports` | `ReportPage` | `SCR-11` | `Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Viewer/Pimpinan` | Ya | Laporan progres kelengkapan akreditasi yang dapat difilter per periode, dicetak, dan diekspor. |
| `/audit-logs` | `AuditTrailPage` | `SCR-12` | `Super Admin`, `Admin Prodi` | Ya | Penelusuran log aktivitas kritis pengguna secara *read-only* (permanen/tidak dapat diubah). |

### 4.2 Rute Sistem Pendukung

| Route | Page Component | Protected | Description |
| :--- | :--- | :---: | :--- |
| `/` | Redirect ke `/dashboard` | Ya | Pengalihan rute root menuju Dashboard Akreditasi (atau `/login` bila belum login). |
| `/unauthorized` | `UnauthorizedPage` | Ya | Halaman informasi akses ditolak (HTTP 403 konseptual) saat peran tidak sesuai. |
| `*` | `NotFoundPage` | Tidak | Halaman fallback (404) ketika URL tidak cocok dengan rute mana pun. |

---

## 5. Role-Based Routing

### 5.1 Rancangan Komponen Pelindung Rute
1. **`PublicRoute`**:
   - Membungkus rute `/login`.
   - Memeriksa status autentikasi dari `useAuth`. Jika sesi masih diverifikasi, tampilkan `LoadingSpinner`. Jika pengguna sudah terautentikasi, alihkan otomatis ke `/dashboard` (`replace: true`) agar halaman login tidak dapat diakses ulang saat sesi aktif.
2. **`ProtectedRoute`**:
   - Membungkus `AppLayout` dan seluruh 11 rute internal (`/dashboard` hingga `/audit-logs`).
   - Memastikan sesi autentikasi aktif dan status akun pengguna adalah `Aktif`. Jika belum login, arahkan ke `/login` sambil menyimpan lokasi asal (`state.from`) untuk pengembalian pasca-login.
3. **`RoleGuard`**:
   - Menerima daftar `allowedRoles` sesuai tabel routing pada Bagian 4.
   - Menggunakan `useRole` untuk membandingkan peran pengguna aktif terhadap `allowedRoles`. Jika tidak termasuk, hentikan render halaman target dan arahkan ke `/unauthorized`.
   - Dapat pula digunakan di tingkat komponen UI (*conditional rendering*) untuk menyembunyikan aksi yang tidak relevan (misalnya tombol hapus/ubah peran).
4. **`UnauthorizedPage`**:
   - Menampilkan pesan jelas berbahasa Indonesia bahwa peran pengguna tidak memiliki kewenangan mengakses halaman tersebut, dilengkapi tombol kembali ke `/dashboard`.
5. **`NotFoundPage`**:
   - Menampilkan informasi bahwa halaman yang diminta tidak ditemukan beserta tombol kembali ke `/dashboard` (jika login) atau `/login` (jika belum login).

### 5.2 Penegakan Aturan Pembatasan Kritis per Peran
- **`Viewer/Pimpinan`**: Dilarang mengakses seluruh halaman pengelolaan (`/users`, `/instruments`, `/criteria`, `/documents`, `/documents/upload`, `/documents/review`, `/documents/validation`, `/audit-logs`). Akses dibatasi pada `/dashboard`, `/monitoring`, dan `/reports` dalam mode baca saja (*read-only*).
- **`Dosen/Staff`**: Dilarang mengakses `/documents/validation` (validasi akhir), `/documents/review` (pemeriksaan awal), `/users`, `/instruments`, `/criteria`, `/reports`, dan `/audit-logs`. Pada `/documents` dan `/documents/upload`, hanya dapat mengelola dokumen yang menjadi tanggung jawabnya dan belum berstatus `Tervalidasi`.
- **`Tim Akreditasi`**: Dilarang mengakses `/users` (pengelolaan akun pengguna) dan `/documents/validation` (validasi akhir). Fokus kewenangan pada pengelolaan dokumen sesuai mandat, pemeriksaan awal (`/documents/review`), pemantauan progres (`/monitoring`), dan laporan (`/reports`).
- **`Admin Prodi`**: Dilarang mengakses `/users` untuk mengubah peran pengguna atau mengelola hak akses RBAC. Fokus kewenangan pada pengelolaan dokumen, penetapan PIC pada `/criteria`, validasi akhir pada `/documents/validation`, pemantauan, dan pelaporan.
- **`Super Admin`**: Memiliki akses administratif penuh termasuk pengelolaan akun dan pengaturan hak akses pada `/users`, pengelolaan instrumen pada `/instruments`, serta pemantauan audit trail pada `/audit-logs`.

### 5.3 Batasan Keamanan Frontend Guard
> **Kewajiban Keamanan:** `ProtectedRoute`, `RoleGuard`, dan penyembunyian menu/tombol di frontend **bukan mekanisme keamanan akhir** dan **tidak menggantikan Supabase RLS maupun Storage Policy**. Setiap kueri tabel PostgreSQL dan akses objek Storage wajib diverifikasi ulang di sisi backend menggunakan JWT pengguna dan aturan RLS.

---

## 6. Komponen Reusable

| No | Komponen | Lokasi | Tanggung Jawab Utama |
| :-: | :--- | :--- | :--- |
| 1 | `AppLayout` | `components/layout/` | Kerangka utama halaman terproteksi yang menyatukan `Sidebar`, `Topbar`, area konten (`Outlet`), dan perilaku responsif drawer mobile. |
| 2 | `Sidebar` | `components/layout/` | Navigasi vertikal permanen (260px di desktop, drawer di mobile) yang menampilkan daftar menu terfilter berdasarkan peran aktif serta badge jumlah antrean verifikasi. |
| 3 | `Topbar` | `components/layout/` | Header lengket (64px) berisi tombol menu mobile, `Breadcrumb`, pemilih periode akreditasi global, identitas pengguna aktif, peran, dan tombol keluar. |
| 4 | `Breadcrumb` | `components/layout/` | Menampilkan jejak hirarki navigasi halaman aktif secara otomatis berdasarkan rute React Router. |
| 5 | `PageHeader` | `components/layout/` | Blok kepala standar tiap halaman berisi judul layar, deskripsi ringkas konteks halaman, dan slot tombol aksi utama (seperti tambah/unggah/ekspor). |
| 6 | `KPICard` | `components/dashboard/` | Kartu ringkasan metrik numerik (persentase kelengkapan, jumlah dokumen per status) dengan ikon Lucide, label semantik, dan subteks pendukung. |
| 7 | `StatusBadge` | `components/common/` | Lencana semantik konsisten untuk 5 status dokumen resmi, status akun (`Aktif`/`Nonaktif`), status instrumen (`Aktif`/`Arsip`), sifat kebutuhan (`Wajib`/`Opsional`), dan peran pengguna. |
| 8 | `DataTable` | `components/tables/` | Tabel data enterprise reusable dengan header kolom terdefinisi, pengguliran horizontal responsif, integrasi `LoadingSpinner` dan `EmptyState`, serta paginasi dasar. |
| 9 | `SearchInput` | `components/common/` | Kolom pencarian standar dengan ikon `Search`, tombol bersihkan teks, dan dukungan *debounce* agar pencarian efisien. |
| 10 | `FilterSelect` | `components/common/` | Dropdown filter standar berlabel (filter kriteria, status dokumen, peran, periode, atau jenis aksi audit). |
| 11 | `FormModal` | `components/common/` | Dialog modal standar untuk form tambah/ubah data (pengguna, instrumen, kriteria, indikator, metadata dokumen) dengan penanganan submit, tombol batal, dan pesan validasi. |
| 12 | `ConfirmDialog` | `components/common/` | Dialog konfirmasi eksplisit berbahasa Indonesia sebelum aksi berisiko atau permanen (misalnya penguncian `Tervalidasi`, pengembalian revisi, atau penonaktifan akun). |
| 13 | `Toast` | `components/common/` | Notifikasi mengambang singkat untuk umpan balik status `sukses`, `error`, `peringatan`, atau `informasi` dengan fitur tutup otomatis dan manual. |
| 14 | `LoadingSpinner` | `components/common/` | Indikator pemuatan seragam untuk transisi autentikasi, pemuatan tabel, dan status *submitting* pada tombol. |
| 15 | `EmptyState` | `components/common/` | Tampilan informatif saat tabel/daftar belum memiliki data atau hasil filter kosong, dilengkapi arahan tindak lanjut opsional. |
| 16 | `ErrorState` | `components/common/` | Tampilan pemulihan kesalahan saat permintaan data gagal, menampilkan pesan error ramah pengguna dan tombol `Coba Lagi`. |
| 17 | `DocumentUpload` | `components/documents/` | Area unggah berkas (*drag-and-drop* / pemilih file) dengan validasi ekstensi (`PDF`, `DOCX`, `XLSX`), validasi ukuran maksimal, dan ringkasan file terpilih. |
| 18 | `DocumentPreview` | `components/documents/` | Panel pratinjau metadata dokumen lengkap, tautan akses berkas terproteksi (*signed URL*), serta indikator penguncian bila berstatus `Tervalidasi`. |
| 19 | `ValidationTimeline` | `components/validation/` | Visualisasi alur verifikasi 2 tahap (*Unggah -> Pemeriksaan Awal Tim Akreditasi -> Validasi Akhir Admin Prodi*) beserta riwayat catatan pemeriksa dan validator. |
| 20 | `ProgressBar` | `components/common/` | Bilah progres horizontal berpersentase dengan warna semantik (hijau, biru, amber) untuk menampilkan capaian kelengkapan per kriteria maupun keseluruhan. |

---

## 7. Custom Hooks

Seluruh custom hooks mengenkapsulasi interaksi state lokal dan pemanggilan lapisan `services/` tanpa menyisipkan logika query database langsung di komponen UI.

1. **`useAuth`** (`src/hooks/useAuth.js`)
   - Mengonsumsi `AuthContext` untuk menyediakan data pengguna terautentikasi, profil peran dari database, status pemuatan sesi (`isLoading`), status login (`isAuthenticated`), serta aksi `login` dan `logout`.
2. **`useRole`** (`src/hooks/useRole.js`)
   - Menurunkan hak akses UI berdasarkan peran pengguna aktif (`Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff`, `Viewer/Pimpinan`).
   - Menyediakan helper pemeriksaan kewenangan deklaratif (misalnya `hasRole(roles)`, `canManageUsers`, `canManageInstruments`, `canInitialReview`, `canFinalValidate`, `canUploadDocument`, `isReadOnly`) serta pengecekan kepemilikan tugas dokumen untuk `Dosen/Staff`.
3. **`useDocuments`** (`src/hooks/useDocuments.js`)
   - Mengelola state daftar dokumen, parameter pencarian/filter (periode, kriteria, status), status loading/error, serta aksi mutasi (unggah dokumen baru, perbarui metadata, ajukan ulang revisi, pemeriksaan awal, dan validasi akhir) melalui `documentService` dan `validationService`.
4. **`useInstruments`** (`src/hooks/useInstruments.js`)
   - Mengelola state hirarki instrumen akreditasi, kriteria, indikator, dan daftar kebutuhan dokumen beserta aksi pembuatan/pembaruan dan penetapan PIC melalui `instrumentService`.
5. **`useDashboard`** (`src/hooks/useDashboard.js`)
   - Menghimpun data ringkasan KPI, progres per kriteria berdasarkan periode aktif, jumlah antrean pemeriksaan/validasi, dan aktivitas audit terbaru dengan memanfaatkan utilitas perhitungan tunggal `utils/completeness.js`.
6. **`useReports`** (`src/hooks/useReports.js`)
   - Mengelola parameter filter laporan (instrumen, periode, kriteria), memanggil `reportService` dan `utils/completeness.js` agar angka identik dengan Dashboard dan Monitoring, serta menangani pemicu cetak/ekspor CSV.

---

## 8. Services

Lapisan `services/` menjadi satu-satunya titik komunikasi antara frontend dan klien Supabase (`src/lib/supabaseClient.js`). Setiap fungsi service wajib membungkus operasi asinkron dalam `try/catch` dan menormalisasi error melalui `utils/errorMapper.js`.

| Service | File | Tanggung Jawab Utama |
| :--- | :--- | :--- |
| `authService` | `services/authService.js` | Menangani sign-in, sign-out, pembacaan sesi aktif, pemantauan perubahan state autentikasi, dan pengambilan profil peran pengguna aktif. |
| `userService` | `services/userService.js` | Operasi daftar pengguna, pembuatan/undangan akun, pembaruan unit/status, dan perubahan peran (dibatasi secara ketat untuk `Super Admin` di sisi RLS). |
| `instrumentService` | `services/instrumentService.js` | Pengelolaan CRUD instrumen akreditasi, kriteria, indikator, kebutuhan dokumen, dan penetapan penanggung jawab (PIC). |
| `documentService` | `services/documentService.js` | Pencarian/daftar dokumen, unggah berkas ke Supabase Storage, penyimpanan metadata ke PostgreSQL, pembaruan metadata dokumen belum terkunci, pengajuan ulang revisi, dan pembuatan *signed URL* sementara untuk pratinjau/unduh aman. |
| `validationService` | `services/validationService.js` | Menangani transisi status tervalidasi 2 tahap: pengajuan hasil **Pemeriksaan Awal** (`Lulus Pemeriksaan Awal` / `Perlu Revisi`) dan **Validasi Akhir** (`Tervalidasi` + kunci / `Perlu Revisi`) sambil menolak transisi tidak sah. |
| `monitoringService` | `services/monitoringService.js` | Mengambil data kebutuhan dokumen dan bukti terkait pada periode tertentu untuk dipetakan oleh `utils/completeness.js` pada layar Monitoring Kelengkapan. |
| `reportService` | `services/reportService.js` | Menyediakan agregasi data rekapitulasi progres per kriteria/indikator/periode untuk layar Laporan serta persiapan dataset ekspor CSV. |
| `auditService` | `services/auditService.js` | Membaca log audit trail dengan filter aktor, rentang tanggal, dan jenis aksi secara *read-only*, serta mencatat jejak aktivitas kritis sesuai aturan bisnis (bersinergi dengan trigger/policy backend). |

---

## 9. Dependensi

Prinsip pemilihan dependensi adalah **minimal, tidak tumpang tindih, dan mudah dipelajari secara bertahap** sesuai kebutuhan 12 layar MVP SIM Akreditasi.

### 9.1 Tabel Evaluasi Dependensi

| Package | Kategori | Fungsi | Alasan Penggunaan | Status |
| :--- | :--- | :--- | :--- | :---: |
| `react` | Runtime Inti | Pustaka komponen UI fungsional dan React Hooks | Fondasi utama seluruh komponen, state lokal, dan `AuthContext` | **Wajib** |
| `react-dom` | Runtime Inti | Renderer pohon komponen React ke DOM browser | Pasangan wajib `react` untuk menjalankan SPA di browser | **Wajib** |
| `react-router-dom` | Routing | Routing SPA, nested layout, dan proteksi rute | Memetakan 12 layar utama (`SCR-01` s.d. `SCR-12`) beserta `PublicRoute`, `ProtectedRoute`, dan `RoleGuard` | **Wajib** |
| `lucide-react` | Ikon | Pustaka ikon vektor tunggal yang ringan (*tree-shakeable*) | Menyediakan seluruh ikon sidebar, KPI, aksi tabel, dan status tanpa perlu pustaka ikon kedua | **Wajib** |
| `tailwindcss` | Styling | Framework CSS *utility-first* | Menerapkan seluruh Design System (warna, spasi, radius, responsivitas) secara konsisten tanpa CSS framework tambahan | **Wajib** |
| `vite` | Dev / Build | Dev server cepat dan bundler produksi berbasis ESM | Membangun aset statis ringan yang optimal untuk hosting Cloudflare Pages | **Wajib** |
| `@vitejs/plugin-react` | Dev / Build | Integrasi kompilasi JSX dan Fast Refresh untuk React | Diperlukan Vite agar file `.jsx` dapat dijalankan dan dibuild dengan lancar | **Wajib** |
| `@tailwindcss/vite` | Dev / Build | Plugin integrasi resmi Tailwind CSS v4 dengan Vite | Integrasi paling ringkas untuk Tailwind v4 tanpa memerlukan konfigurasi `postcss` maupun `autoprefixer` terpisah | **Wajib** |
| `@supabase/supabase-js` | Integrasi Backend | SDK klien resmi Supabase (Auth, PostgreSQL, Storage) | Disiapkan khusus untuk tahap integrasi backend agar tahap awal tetap fokus pada kerangka UI, routing, dan komponen | **Ditunda** |
| `postcss` & `autoprefixer` | Dev / Build (Alternatif v3) | Pipeline CSS jika proyek memilih Tailwind CSS v3 | Hanya dipakai **jika** menggunakan Tailwind v3; tidak dipasang bila sudah memakai Tailwind v4 (`@tailwindcss/vite`) | **Opsional** |
| `redux` / `@reduxjs/toolkit` / `zustand` | State Management | Manajemen state global kompleks | Berlebihan untuk skala MVP; cukup menggunakan `AuthContext` dan React Hooks bawaan | **Dihapus** |
| `@mui/material` / `antd` / `bootstrap` | Pustaka UI | Komponen UI siap pakai pihak ketiga | Tumpang tindih dengan Tailwind CSS, memperbesar ukuran bundle, dan menyulitkan penyesuaian presisi ke prototipe Google Stitch | **Dihapus** |
| `react-icons` / `@heroicons/react` | Ikon Tambahan | Pustaka ikon kedua | Tumpang tindih dengan `lucide-react`; sistem hanya menggunakan satu pustaka ikon | **Dihapus** |
| `recharts` / `chart.js` | Visualisasi Grafik | Grafik statistik interaktif | Belum diperlukan pada MVP; progres kelengkapan cukup direpresentasikan dengan `KPICard`, `ProgressBar`, dan tabel ringkasan | **Dihapus** |
| `axios` | HTTP Client | Klien permintaan HTTP eksternal | Tumpang tindih karena komunikasi backend langsung ditangani oleh `@supabase/supabase-js` | **Dihapus** |

### 9.2 Rekomendasi Dependensi Final

- **Tahap 1 — Kerangka Frontend & 12 Layar MVP (Total 8 paket inti):**
  - `dependencies`: `react`, `react-dom`, `react-router-dom`, `lucide-react`
  - `devDependencies`: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite` *(khusus Tailwind v4; ganti `@tailwindcss/vite` dengan `postcss` + `autoprefixer` hanya jika tim memilih Tailwind v3)*
- **Tahap 2 — Integrasi Backend (+1 paket):**
  - `dependencies`: `@supabase/supabase-js`

> Dengan komposisi ini, tidak ada duplikasi pustaka UI, hanya ada satu pustaka ikon (`lucide-react`), tanpa Redux atau pustaka grafik, dan seluruh kebutuhan 12 layar MVP tetap terpenuhi secara ringan serta mudah dipelajari.

---

## 10. Design System

Antarmuka mengikuti gaya **Clean Minimalist Enterprise Dashboard (Light Mode)** sesuai prototipe Google Stitch.

### 10.1 Color Tokens

| Peran Warna | Kode Hex | Penggunaan Utama |
| :--- | :--- | :--- |
| **Primary** | `#2563EB` | Tombol aksi utama, menu aktif, tautan, indikator tahap aktif, fokus input. |
| **Primary Hover** | `#1D4ED8` | Status hover/tekan pada tombol dan elemen interaktif primer. |
| **Background** | `#F8FAFC` | Latar belakang utama kanvas halaman dan header tabel. |
| **Surface** | `#FFFFFF` | Latar kartu, panel form, tabel, sidebar, topbar, dan modal. |
| **Success** | `#16A34A` | Status `Tervalidasi`, status akun/instrumen `Aktif`, progres capaian tinggi, toast sukses. |
| **Warning** | `#D97706` | Status `Menunggu Pemeriksaan`, badge antrean pemeriksaan, peringatan non-fatal. |
| **Danger** | `#DC2626` | Status `Perlu Revisi`, pesan error validasi, tombol aksi pengembalian/penonaktifan. |
| **Primary Text** | `#0F172A` | Judul halaman, nilai KPI, isi utama tabel, dan label utama. |
| **Secondary Text** | `#64748B` | Subjudul, metadata pendukung, teks bantuan form, breadcrumb, dan placeholder. |
| **Border** | `#E2E8F0` | Garis tepi kartu, pembatas sidebar/topbar, garis input, dan pemisah baris tabel. |

### 10.2 Typography
- **Font Family:** `Inter`, fallback `system-ui, -apple-system, sans-serif`.
- **Skala Tipografi:**
  - Judul halaman (`PageHeader`): `20px–24px`, `font-bold`, `text-[#0F172A]`.
  - Judul kartu/seksi: `14px–16px`, `font-semibold`.
  - Teks isi & sel tabel: `14px`, `font-normal`.
  - Label form, metadata, badge, header tabel: `11px–12px`, `font-medium`/`font-semibold`.
  - Angka KPI & persentase: menggunakan `tabular-nums` agar sejajar secara vertikal.

### 10.3 Spacing & Border Radius
- **Spacing System:** Menggunakan kelipatan 4px (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`) dengan padding halaman `16px` (mobile) hingga `24px` (desktop), jarak antar kartu `16px–20px`.
- **Border Radius:**
  - `8px` (`rounded-lg`): tombol, input teks, dropdown, item menu sidebar.
  - `12px` (`rounded-xl`): kartu KPI, banner notifikasi, kotak filter.
  - `16px` (`rounded-2xl`): panel besar, kontainer tabel utama, modal, dan kartu login.

### 10.4 Pola Komponen Standar
- **Layout:** Sidebar tetap `260px` di kiri (desktop), Topbar sticky `64px`, konten utama maksimal `1440px` terpusat.
- **Buttons:** Variasi *Primary* (`#2563EB`), *Secondary/Outline* (latar `#FFFFFF`, border `#E2E8F0`), *Success* (`#16A34A` khusus pengesahan final), dan *Danger* (`#DC2626` / latar merah lembut untuk permintaan revisi). Tinggi minimal `38px–44px` dengan state `disabled` yang jelas.
- **Forms:** Label di atas input, penanda bintang merah (`*`) untuk field wajib, pesan error inline tepat di bawah field, dan fokus cincin `#2563EB`.
- **Tables:** Header berlatar `#F8FAFC` dengan huruf kapital kecil (`11px`), baris berjarak lega (`py-3.5`), hover halus `#F8FAFC`, dan pembungkus `overflow-x-auto`.
- **Status Badges (5 Status Dokumen Resmi):**
  - `Belum Tersedia`: Latar abu-abu lembut, teks `#64748B`, border `#E2E8F0`.
  - `Menunggu Pemeriksaan`: Latar amber lembut, teks `#D97706`.
  - `Perlu Revisi`: Latar merah lembut, teks `#DC2626`.
  - `Lulus Pemeriksaan Awal`: Latar biru lembut, teks `#2563EB`.
  - `Tervalidasi`: Latar hijau lembut, teks `#16A34A` dilengkapi ikon gembok (*locked*).
- **Responsive Behavior:**
  - *Desktop (`>= 1024px`):* Sidebar permanen tampil, grid KPI 4 kolom, layar Pemeriksaan/Validasi memakai layout 2 panel (antrean kiri + inspeksi kanan).
  - *Tablet (`768px–1023px`):* Sidebar berubah menjadi drawer *slide-over*, grid KPI 2 kolom.
  - *Mobile (`< 768px`):* Grid 1 kolom, tabel dapat digulir horizontal, tombol aksi menumpuk rapi tanpa memotong teks.

---

## 11. State Management

1. **Global Authentication State (`AuthContext`)**:
   - Hanya menyimpan state yang bersifat lintas aplikasi: objek sesi autentikasi, profil pengguna (termasuk peran resmi dan status akun), serta status inisialisasi autentikasi (`authReady`).
   - Disediakan di level root `App.jsx` dan diakses melalui hook `useAuth`.
2. **Local & Domain State (React Hooks)**:
   - State halaman (filter, kata kunci pencarian, halaman aktif tabel, modal terbuka/tertutup, nilai form, pratinjau dokumen) dikelola lokal dengan `useState`, `useMemo`, dan `useCallback`.
   - Pengambilan data asinkron dikelola oleh custom hooks (`useDocuments`, `useInstruments`, `useDashboard`, `useReports`).
3. **Konsistensi Periode & Kelengkapan**:
   - Filter periode aktif disinkronkan agar setiap perhitungan kelengkapan pada Dashboard, Monitoring, dan Laporan menggunakan parameter periode dan rumus yang sama (`utils/completeness.js`).
4. **Batasan:** Tidak menggunakan Redux, MobX, atau pustaka state global tambahan pada tahap MVP untuk menjaga kompleksitas tetap rendah dan mudah dipelihara.

---

## 12. Error Handling

Setiap alur data asinkron wajib menangani **lima kondisi antarmuka** secara eksplisit:

| State | Pemicu | Tampilan Standar |
| :--- | :--- | :--- |
| **Loading State** | Permintaan data berlangsung, verifikasi sesi awal, atau pengiriman form. | Menampilkan `LoadingSpinner` pada area konten/tabel atau status `disabled` + spinner pada tombol aksi. |
| **Empty State** | Permintaan berhasil namun tidak ada baris data atau filter tidak menghasilkan kecocokan. | Menampilkan `EmptyState` dengan judul, penjelasan kontekstual, dan tombol aksi yang relevan (misalnya unggah dokumen atau reset filter). |
| **Error State** | Kegagalan jaringan, kegagalan otorisasi API, error validasi server, atau pelanggaran aturan bisnis. | Menampilkan `ErrorState` dengan tombol `Coba Lagi` untuk pemuatan halaman, pesan inline merah pada form, atau `Toast` error untuk aksi mutasi. |
| **Success State** | Penyimpanan data, pengunggahan berkas, kelulusan pemeriksaan awal, atau pengesahan validasi akhir berhasil. | Menampilkan `Toast` sukses berbahasa Indonesia, menutup modal (jika ada), dan menyegarkan daftar data terkait. |
| **Unauthorized State** | Pengguna mencoba membuka rute di luar perannya atau menerima respons 403 dari kebijakan RLS. | Mengarahkan ke `UnauthorizedPage` (untuk rute) atau menampilkan pesan penolakan akses yang jelas tanpa menyingkap detail tabel/kebijakan internal. |

### Aturan Penanganan Error Teknis
- Setiap fungsi di `services/` wajib memakai `try/catch` dan menerjemahkan pesan error teknis Supabase/PostgREST melalui `utils/errorMapper.js` ke pesan Bahasa Indonesia yang aman dan jelas.
- Kesalahan render tak terduga di tingkat pohon komponen React ditangkap oleh `ErrorBoundary` global agar layar tidak menjadi putih kosong.

---

## 13. Persiapan Integrasi Supabase

### 13.1 Variabel Lingkungan Publik (Aman di Browser)
Frontend hanya membaca konfigurasi publik melalui mekanisme Vite (`import.meta.env.VITE_*`):
- `VITE_SUPABASE_URL` — URL endpoint proyek Supabase.
- `VITE_SUPABASE_ANON_KEY` — *Publishable/Anon key* publik yang dirancang khusus untuk klien browser bersama RLS.

> **Larangan Mutlak:** Jangan pernah menyimpan `SUPABASE_SERVICE_ROLE_KEY`, password database PostgreSQL, atau secret key apa pun pada kode frontend, repositori Git, maupun variabel berawalan `VITE_`.

### 13.2 Pemetaan Titik Integrasi
1. **Supabase Auth (`authService` & `AuthContext`)**:
   - Menggunakan autentikasi sesi resmi Supabase (`signInWithPassword` / SSO sesuai kebijakan prodi) dan listener `onAuthStateChange` untuk menjaga sinkronisasi sesi otomatis.
   - Setelah login berhasil, frontend mengambil profil dan peran resmi pengguna dari tabel profil pengguna (tidak menggunakan klaim peran yang dapat diubah dari `localStorage`).
2. **PostgreSQL via Supabase Client (`services/*`)**:
   - Seluruh operasi CRUD terhadap tabel instrumen, kriteria, indikator, kebutuhan dokumen, dokumen, pengguna, dan audit log dilakukan melalui klien `supabase.from(...)` dengan parameter terikat (*parameterized*) dan pembatasan kolom yang diperlukan saja.
   - Aturan transisi status 2 tahap (`Menunggu Pemeriksaan` -> `Lulus Pemeriksaan Awal` -> `Tervalidasi`), larangan modifikasi dokumen `Tervalidasi`, dan isolasi periode diverifikasi di frontend **dan** ditegakkan oleh constraint/trigger/RLS PostgreSQL.
3. **Supabase Storage (`documentService`)**:
   - Dokumen akreditasi disimpan pada **private bucket** (bukan public bucket) dengan struktur path terstandar per periode/instrumen/kebutuhan dokumen.
   - Pratinjau dan pengunduhan dokumen wajib meminta **Signed URL berjangka waktu singkat** sehingga pengguna tidak berwenang tidak dapat mengakses tautan dokumen sensitif secara langsung.
4. **Row Level Security (RLS) & Storage Policies**:
   - Seluruh kebijakan otorisasi peran (termasuk batasan kepemilikan `Dosen/Staff`, pembatasan baca `Viewer/Pimpinan`, larangan ubah peran oleh `Admin Prodi`, serta immutability `audit_logs` dan dokumen `Tervalidasi`) ditegakkan di lapisan PostgreSQL RLS dan Storage Policy.
5. **Kesiapan Hosting Cloudflare Pages**:
   - Hasil build statis Vite (`dist/`) dideploy ke Cloudflare Pages dengan aturan *SPA fallback* (`/* /index.html 200`) agar pemuatan langsung (*hard refresh*) pada rute React Router seperti `/documents/validation` tidak menghasilkan error 404 dari server statis.

---

## 14. Strategi Pengujian

Pengujian frontend dirancang sistematis pada enam area utama sebelum integrasi penuh dan rilis:

1. **Pengujian Routing**:
   - Memverifikasi seluruh 12 rute (`SCR-01` s.d. `SCR-12`) merender halaman yang tepat.
   - Memverifikasi rute root `/` dialihkan ke `/dashboard` dan URL tidak dikenal dialihkan ke `NotFoundPage`.
2. **Pengujian Protected Routes**:
   - Pengguna tanpa sesi yang mengakses `/dashboard` atau `/documents/upload` wajib dialihkan ke `/login`.
   - Pengguna yang sudah login dan membuka `/login` wajib dialihkan kembali ke `/dashboard`.
3. **Pengujian Role-Based Navigation & Access Guard**:
   - Menguji tiap peran dari 5 peran standar:
     - `Viewer/Pimpinan` hanya melihat menu Dashboard, Monitoring, dan Laporan; akses langsung ke `/documents` atau `/users` diarahkan ke `UnauthorizedPage`.
     - `Dosen/Staff` tidak melihat menu Pemeriksaan Awal/Validasi Akhir; akses langsung ke `/documents/validation` diarahkan ke `UnauthorizedPage`.
     - `Tim Akreditasi` tidak dapat mengakses `/users` maupun `/documents/validation`.
     - `Admin Prodi` dapat mengakses `/documents/validation`, namun tidak dapat mengakses `/users` untuk mengubah peran pengguna.
     - `Super Admin` dapat mengakses `/users`, `/instruments`, dan `/audit-logs`.
4. **Pengujian Validasi Form & Aturan Bisnis UI**:
   - Menguji penolakan unggah dokumen tanpa metadata wajib atau tanpa kebutuhan dokumen yang valid.
   - Menguji validasi ekstensi file (hanya `PDF`, `DOCX`, `XLSX`) dan batas ukuran berkas.
   - Menguji kewajiban pengisian catatan revisi saat menolak/mengembalikan dokumen pada Tahap 1 maupun Tahap 2.
   - Memverifikasi dokumen berstatus `Tervalidasi` menonaktifkan kontrol sunting dan menampilkan indikator terkunci.
   - Memverifikasi kesamaan angka persentase kelengkapan pada Dashboard, Monitoring, dan Laporan untuk periode yang sama (dokumen `Perlu Revisi` dan periode berbeda tidak ikut dihitung valid).
5. **Pengujian Responsive Layout**:
   - Memverifikasi tata letak pada breakpoint desktop (`1280px+`), tablet (`768px`), dan mobile (`375px`): drawer sidebar berfungsi, tabel dapat digulir horizontal tanpa merusak lebar halaman, dan modal tetap dapat digulir.
6. **Pengujian Rendering Komponen & State**:
   - Memverifikasi seluruh 20 komponen reusable merender dengan benar pada kondisi *normal*, `LoadingSpinner`, `EmptyState`, `ErrorState`, serta warna semantik `StatusBadge` untuk kelima status dokumen.

---

## 15. Kriteria Penerimaan

Dokumen spesifikasi dan kerangka implementasi frontend dinyatakan **diterima** apabila memenuhi seluruh kriteria berikut:

- [ ] Seluruh 12 layar utama (`SCR-01` hingga `SCR-12`) terpetakan secara konsisten pada React Router DOM beserta halaman sistem (`UnauthorizedPage` dan `NotFoundPage`).
- [ ] Seluruh 5 peran standar (`Super Admin`, `Admin Prodi`, `Tim Akreditasi`, `Dosen/Staff`, `Viewer/Pimpinan`) digunakan secara tepat tanpa penambahan atau perubahan nama peran.
- [ ] Seluruh 5 status dokumen standar (`Belum Tersedia`, `Menunggu Pemeriksaan`, `Perlu Revisi`, `Lulus Pemeriksaan Awal`, `Tervalidasi`) terakomodasi konsisten pada badge, filter, dan alur 2 tahap.
- [ ] Struktur folder modular (`assets`, `components`, `pages`, `routes`, `hooks`, `contexts`, `services`, `lib`, `utils`, `constants`, `styles`) diterapkan secara disiplin tanpa penumpukan logika di `App.jsx`.
- [ ] Seluruh 20 komponen reusable, 6 custom hooks, dan 8 services memiliki batas tanggung jawab yang jelas dan teruji.
- [ ] Dependensi dijaga tetap minimal sesuai daftar spesifikasi tanpa pustaka berlebih di luar kebutuhan MVP.
- [ ] Seluruh Design System (Light Mode, 10 color tokens, tipografi `Inter`, radius `8px/12px/16px`, dan responsivitas) selaras dengan prototipe Google Stitch.
- [ ] Lima kondisi UX (`Loading`, `Empty`, `Error`, `Success`, `Unauthorized`) tersedia dan menggunakan Bahasa Indonesia secara menyeluruh.
- [ ] Konfigurasi integrasi Supabase tidak mengekspos secret key apa pun dan menegaskan bahwa Supabase RLS & Storage Policy adalah penegak keamanan akhir.
- [ ] Tidak ada fitur di luar ruang lingkup MVP serta mencantumkan kejelasan bahwa sistem merupakan aplikasi internal Prodi TI dan bukan sistem penilaian resmi LAM INFOKOM.
