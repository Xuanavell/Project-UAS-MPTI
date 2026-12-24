# SiagaGempa Jateng — Aplikasi Demo PWA (SKPL-SC-08 Revisi B)

Aplikasi demo **Progressive Web App (PWA) Sistem Informasi dan Peringatan Dini Gempa** berbasis data terbuka **BMKG** untuk wilayah pilot **Provinsi Jawa Tengah**, disusun mengikuti seluruh spesifikasi dalam dokumen **SKPL-SC-08 Revisi B** (Kelompok 08 — Teknik Informatika UDINUS).

---

## Cara Menjalankan Aplikasi Demo

### Opsi 1 (Disarankan — Mendukung Live API BMKG & Service Worker PWA)
1. Klik dua kali file **`start-demo.bat`**, atau jalankan perintah berikut di terminal pada folder proyek:
   ```powershell
   php -S localhost:8085
   ```
2. Buka browser modern (Chrome / Edge / Firefox) dan akses:
   - **Aplikasi Demo:** `http://localhost:8085`
   - **Dokumen Mockup UI/UX (Siap Cetak / Simpan PDF untuk Dosen):** `http://localhost:8085/mockup.html`

### Opsi 2 (Deploy Online ke Streamlit Community Cloud)
1. Upload / push seluruh folder proyek ini ke repository **GitHub**.
2. Buka **https://share.streamlit.io** lalu klik **Create app / New app**.
3. Pilih repository GitHub dan branch Anda (mis. `main`), lalu isi:
   - **Main file path:** `streamlit_app.py`
4. Klik **Deploy**. Streamlit akan otomatis membaca `requirements.txt` dan `.streamlit/config.toml`, menarik data live BMKG dari sisi server Python (tanpa perlu PHP), dan menampilkan aplikasi secara penuh (*full-screen*).

### Opsi 3 (Tanpa Server)
Langsung buka file `index.html` di browser. Data gempa otomatis menggunakan *Dataset Referensi BMKG (Cache Lokal)* apabila browser membatasi permintaan jaringan dari protokol `file://`.

---

## Pemetaan Fitur SKPL-SC-08 pada Aplikasi Demo

| Kode SKPL | Use Case / Fitur | Implementasi pada Demo |
|---|---|---|
| **SKPL-F001** | **UC-01** Melihat Informasi Gempa | Menu **Info Gempa** (`GempaController`): menarik data terbuka resmi BMKG (`autogempa`, `gempaterkini`, `gempadirasakan`) via proxy `api/bmkg.php` dengan fallback cache lokal, lengkap dengan magnitudo, kedalaman, koordinat episenter, skala MMI, status potensi tsunami, serta peta episenter Leaflet/OSM. |
| **SKPL-F002** | **UC-02** Menerima Notifikasi Peringatan Gempa | `AlertController` + **Panel Simulasi Demo** (ikon `🧪`): menghitung radius lokasi GPS & batas magnitudo pengguna, membunyikan **alarm audio** (Web Audio API), menampilkan **pop-up darurat**, Web Push Notification browser, serta mencatat riwayat ke `LogNotifikasiPengguna` (ikon `🔔`). |
| **SKPL-F003** | **UC-03** Melihat Peta Titik Kumpul Aman | Menu **Titik Kumpul** (`EvakuasiController`): peta GIS interaktif **Leaflet + OpenStreetMap** berisi **52 titik kumpul aman terverifikasi di Jawa Tengah** (memenuhi KPI ≥ 50 titik), filter Kab/Kota & kategori, perhitungan jarak & estimasi waktu jalan kaki/kendaraan, jalur rute evakuasi, serta **Panel Admin/BMKG** untuk menambah/menghapus data titik kumpul. |
| **SKPL-F004** | **UC-04** Melihat Panduan Mitigasi Gempa | Menu **Panduan Mitigasi** (`MitigasiController`): panduan terstruktur 3 fase (**Sebelum**, **Saat / Drop-Cover-Hold On**, **Setelah Gempa**) × 3 lokasi (**Rumah**, **Sekolah**, **Tempat Umum**), checklist interaktif yang tersimpan lokal, serta daftar **Nomor Darurat Resmi (112, 119, 115, 113, 110, BPBD Jateng, BMKG)** yang 100% bisa diakses *offline*. |
| **SKPL-F005** | **UC-05** Melihat Materi Edukasi Ramah Anak | Menu **Edukasi Anak** (`EdukasiController`): 5 modul sesuai jenjang (**PAUD/TK**, **SD**) dan media (**Komik/Cerita Bergambar SVG** + narasi suara Bahasa Indonesia, **Infografis Tas Siaga & Skala MMI**, serta **Kuis Simulasi Interaktif** berhadiah lencana bintang). |
| **SKPL-F006** | **UC-06** Memilih Mode Pengguna | Menu **Mode & Pengaturan** (`ProfilController`): mendukung 3 mode peran (**Masyarakat Umum**, **Guru/Sekolah**, **Orang Tua**) yang mengubah tema warna, pintasan beranda, rekomendasi pesan "Saya Aman", dan instruksi alarm darurat. |
| **SKPL-F007** | **UC-07** Mengirim Konfirmasi Keselamatan ("Saya Aman") | Menu **Saya Aman** (`SafetyController`): pengiriman status keselamatan instan beserta koordinat GPS, stempel waktu, catatan opsional, dan daftar kontak darurat terpilih. Mendukung **Outbox Offline** (`simpanOutboxOffline()`) yang otomatis tersinkron saat koneksi pulih. |

### Implementasi Statechart Diagram (Bab 3.4 SKPL)
Status sistem dapat dipantau langsung pada badge di pojok kanan atas aplikasi:
1. **`Init_Config`**: Muncul saat pertama kali membuka aplikasi (meminta izin GPS, notifikasi, dan pemilihan mode awal).
2. **`Idle_Monitoring`**: Status siaga normal sambil menyinkronkan data BMKG secara berkala.
3. **`Offline_Cached`**: Aktif otomatis saat perangkat *offline* (atau melalui tombol simulasi offline di panel `🧪`).
4. **`Emergency_Alert`**: Aktif saat peringatan dini gempa signifikan diterima dalam radius pengguna.
5. **`Safety_Confirmation`**: Aktif saat pengguna mengirimkan laporan keselamatan "Saya Aman".

---

## Panduan Singkat Presentasi Demo
1. Mulai dari layar onboarding **`Init_Config`**, pilih salah satu peran (misalnya **Guru/Sekolah**).
2. Tunjukkan **Beranda** yang terpersonalisasi serta **Info Gempa (UC-01)** dengan peta episenter BMKG.
3. Buka **Peta Titik Kumpul (UC-03)** untuk menampilkan 52 titik kumpul aman Jawa Tengah beserta rute evakuasi terdekat.
4. Klik tombol **`🧪 Panel Simulasi Demo`** di sidebar/header → klik **Gempa M 5.8 Semarang** untuk mendemokan **UC-02 (`Emergency_Alert`)** lengkap dengan alarm audio-visual, lalu lanjutkan ke tombol **"Saya Aman" (UC-07)**.
5. Aktifkan **Simulasi Mode Offline** pada panel `🧪` untuk membuktikan **SKPL-N10 (`Offline_Cached`)**: buka **Panduan Mitigasi (UC-04)** dan kirim **"Saya Aman"** (akan masuk antrean *Outbox Offline*), lalu pulihkan koneksi online untuk melihat sinkronisasi otomatis.
6. Buka **Edukasi Anak (UC-05)** untuk mencoba komik bergambar dengan narasi suara dan kuis simulasi anak.
