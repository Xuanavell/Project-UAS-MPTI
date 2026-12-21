/**
 * Panduan Mitigasi Gempa Bumi (UC-04) & Nomor Darurat Resmi
 * Terstruktur dalam 3 fase (Sebelum, Saat, Setelah Gempa) dan 3 konteks lokasi (Rumah, Sekolah, Tempat Umum).
 * Dapat diakses penuh secara luring (Offline_Cached).
 */
window.PANDUAN_MITIGASI_DATA = [
  // FASE 1: SEBELUM GEMPA
  {
    idPanduan: 'MIT-01',
    fase: 'Sebelum',
    kategoriLokasi: 'Rumah',
    judul: 'Siapkan Tas Siaga Bencana & Peta Evakuasi Keluarga',
    ringkasan: 'Persiapan mandiri di rumah sebelum bencana terjadi sangat menentukan kecepatan penyelamatan keluarga.',
    icon: 'briefcase',
    kontenLangkah: [
      'Siapkan Tas Siaga Bencana berisi air minum (untuk 3 hari), makanan tahan lama, obat-obatan & P3K, senter + baterai cadangan, peluit, masker, serta salinan dokumen penting dalam plastik kedap air.',
      'Kencangkan lemari, rak buku, televisi, dan perabot tinggi ke dinding agar tidak roboh menimpa anak atau anggota keluarga.',
      'Sepakati titik kumpul aman keluarga di luar rumah dan pastikan seluruh anggota keluarga tahu cara mematikan katup gas serta sakelar listrik utama.',
      'Simpan kontak darurat keluarga dan sekolah pada fitur "Saya Aman" di aplikasi SiagaGempa agar mudah diakses saat panik.'
    ],
    checklist: [
      'Air minum & makanan siap saji (min. 3 hari)',
      'Kotak P3K, obat rutin keluarga, & masker',
      'Senter LED, powerbank terisi penuh, & peluit',
      'Salinan KK, KTP, akta anak dalam map tahan air',
      'Kontak darurat keluarga sudah tersimpan di aplikasi'
    ]
  },
  {
    idPanduan: 'MIT-02',
    fase: 'Sebelum',
    kategoriLokasi: 'Sekolah',
    judul: 'Kesiapsiagaan Satuan Pendidikan & Simulasi Rutin SD',
    ringkasan: 'Panduan bagi Guru/Sekolah untuk menyiapkan lingkungan belajar yang aman gempa bagi siswa.',
    icon: 'graduationCap',
    kontenLangkah: [
      'Aktifkan Mode Guru/Sekolah di aplikasi SiagaGempa dan pastikan izin notifikasi push serta GPS perangkat guru selalu aktif.',
      'Tentukan jalur evakuasi kelas yang bebas hambatan (tidak terhalang meja/kursi) menuju lapangan sekolah atau titik kumpul aman terdekat.',
      'Pasang rambu jalur evakuasi berwarna hijau mencolok setinggi pandangan mata siswa SD.',
      'Laksanakan latihan simulasi "Merunduk, Berlindung, Berpegangan" minimal 2 kali setiap semester menggunakan Materi Edukasi Ramah Anak.'
    ],
    checklist: [
      'Daftar absensi harian siswa mudah dibawa guru saat evakuasi',
      'Kotak P3K dan megafon/peluit tersedia di ruang guru',
      'Jalur keluar ruang kelas bebas barang penghalang',
      'Orang tua siswa mengetahui lokasi titik kumpul resmi sekolah'
    ]
  },
  {
    idPanduan: 'MIT-03',
    fase: 'Sebelum',
    kategoriLokasi: 'Tempat Umum',
    judul: 'Mengenali Jalur Evakuasi di Ruang Publik',
    ringkasan: 'Biasakan memindai area aman setiap kali memasuki gedung bertingkat, pasar, atau tempat ibadah.',
    icon: 'building',
    kontenLangkah: [
      'Perhatikan lokasi pintu darurat, tangga darurat (bukan lift), dan area lapangan terbuka terdekat begitu tiba di tempat umum.',
      'Cek peta Titik Kumpul Aman wilayah Jawa Tengah pada aplikasi saat bepergian ke kabupaten/kota baru.',
      'Pastikan baterai ponsel terjaga dan fitur cache luring aplikasi sudah termuat agar panduan tetap bisa dibuka meski sinyal terputus.'
    ],
    checklist: [
      'Mengetahui posisi tangga darurat terdekat',
      'Mengetahui lokasi titik kumpul aman di sekitar area',
      'Nomor darurat 112 dan kontak keluarga tersimpan'
    ]
  },

  // FASE 2: SAAT GEMPA
  {
    idPanduan: 'MIT-04',
    fase: 'Saat',
    kategoriLokasi: 'Rumah',
    judul: 'Teknik Drop – Cover – Hold On di Dalam Rumah',
    ringkasan: 'Tetap tenang! Jangan berlari keluar saat guncangan masih kuat karena risiko tertimpa kaca dan genteng.',
    icon: 'shield',
    kontenLangkah: [
      'DROP (Merunduk): Segera jatuhkan tubuh ke posisi lutut dan tangan agar tidak terjatuh akibat guncangan.',
      'COVER (Berlindung): Lindungi kepala dan leher dengan kedua tangan, lalu masuk ke kolong meja yang kokoh atau merapat ke dinding struktur bagian dalam yang jauh dari kaca/lemari.',
      'HOLD ON (Berpegangan): Pegang erat kaki meja hingga guncangan benar-benar berhenti.',
      'Bantu anak-anak dan lansia untuk ikut berlindung. Jika berada di dapur, segera matikan kompor hanya jika dapat dilakukan dalam 1–2 detik tanpa membahayakan diri.'
    ],
    checklist: [
      'Merunduk dan lindungi kepala serta leher',
      'Jauhi jendela kaca, cermin, dan lemari tinggi',
      'Bertahan di bawah meja kokoh sampai guncangan reda'
    ]
  },
  {
    idPanduan: 'MIT-05',
    fase: 'Saat',
    kategoriLokasi: 'Sekolah',
    judul: 'Prosedur Perlindungan Murid di Kelas (Guru/Sekolah)',
    ringkasan: 'Siswa SD sangat bergantung pada instruksi tenang dan tegas dari guru saat gempa terjadi.',
    icon: 'users',
    kontenLangkah: [
      'Guru segera memberi aba-aba lantang dan tenang: "GEMPA! SEMUA MERUNDUK, MASUK KOLONG MEJA, LINDUNGI KEPALA!"',
      'Instruksikan siswa melindungi kepala dengan tas sekolah/buku tebal dan berpegangan pada kaki meja.',
      'Guru berdiri di dekat pintu kelas (menahan pintu agar tidak macet jika memungkinkan) sambil mengawasi seluruh siswa.',
      'Dilarang membiarkan siswa berlari panik ke koridor atau tangga selama guncangan masih berlangsung.'
    ],
    checklist: [
      'Aba-aba tenang diberikan oleh guru kelas',
      'Seluruh murid berlindung di bawah meja & melindungi kepala',
      'Pintu kelas terbuka agar akses evakuasi tidak terjepit'
    ]
  },
  {
    idPanduan: 'MIT-06',
    fase: 'Saat',
    kategoriLokasi: 'Tempat Umum',
    judul: 'Tindakan Cepat di Luar Ruangan, Gedung, & Kendaraan',
    ringkasan: 'Sesuaikan langkah penyelamatan dengan posisi Anda saat guncangan terjadi.',
    icon: 'alertTriangle',
    kontenLangkah: [
      'Di Luar Ruangan: Menjauh dari gedung tinggi, tiang listrik, baliho, pohon besar, dan jembatan; arahkan ke area terbuka luas lalu merunduk.',
      'Di Gedung Bertingkat / Mal: JANGAN gunakan lift/eskalator. Berlindung di dekat kolom struktur beton, jauhi etalase kaca.',
      'Saat Berkendara: Tepikan kendaraan secara perlahan di tempat terbuka (jauh dari jembatan layang, terowongan, dan tiang listrik), tarik rem tangan, dan tetap berada di dalam kendaraan sampai guncangan berhenti.'
    ],
    checklist: [
      'Tidak menggunakan lift saat gempa',
      'Menjauhi tiang listrik, kaca, dan papan reklame',
      'Menepikan kendaraan di lokasi terbuka jika sedang menyetir'
    ]
  },

  // FASE 3: SETELAH GEMPA
  {
    idPanduan: 'MIT-07',
    fase: 'Setelah',
    kategoriLokasi: 'Rumah',
    judul: 'Evakuasi Aman, Cek Kondisi, & Kirim "Saya Aman"',
    ringkasan: 'Waspadai gempa susulan, cek kebocoran gas/listrik, lalu segera kabari keluarga.',
    icon: 'checkCircle',
    kontenLangkah: [
      'Setelah guncangan berhenti, keluar rumah dengan tertib menuju Titik Kumpul Aman terdekat sambil tetap melindungi kepala.',
      'Periksa kondisi luka pada seluruh anggota keluarga dan berikan pertolongan pertama bila diperlukan.',
      'Tekan tombol "Saya Aman" di aplikasi SiagaGempa untuk mengirim koordinat GPS & kabar keselamatan ke keluarga tanpa membebani panggilan telepon seluler.',
      'Jangan menyalakan korek api jika tercium bau gas. Pantau informasi gempa susulan resmi hanya dari BMKG melalui aplikasi.'
    ],
    checklist: [
      'Keluar bangunan menuju area terbuka/titik kumpul',
      'Cek kondisi seluruh anggota keluarga',
      'Kirim konfirmasi keselamatan "Saya Aman" ke kontak darurat',
      'Waspadai gempa susulan dan retakan bangunan'
    ]
  },
  {
    idPanduan: 'MIT-08',
    fase: 'Setelah',
    kategoriLokasi: 'Sekolah',
    judul: 'Evakuasi Barisan Siswa & Pendataan Keselamatan Sekolah',
    ringkasan: 'Langkah terstruktur bagi guru untuk mengevakuasi siswa ke titik kumpul dan melapor ke wali murid.',
    icon: 'clipboard',
    kontenLangkah: [
      'Begitu guncangan berhenti, guru memimpin barisan siswa keluar kelas dengan cepat namun tidak berlari/saling dorong (prinsip 3T: Tidak berlari, Tidak mendorong, Tidak kembali mengambil barang).',
      'Bawa daftar absensi kelas dan arahkan seluruh siswa ke Titik Kumpul Aman sekolah (lihat peta GIS pada aplikasi).',
      'Lakukan hitung ulang jumlah siswa (absensi darurat) dan periksa kondisi fisik maupun psikologis anak agar tetap tenang.',
      'Gunakan fitur "Saya Aman" (Mode Guru/Sekolah) untuk mengirimkan status keselamatan rombongan kelas beserta lokasi titik kumpul kepada grup Orang Tua/Wali Murid.'
    ],
    checklist: [
      'Siswa dievakuasi tertib tanpa kembali mengambil tas',
      'Absensi ulang seluruh murid telah lengkap di titik kumpul',
      'Kabar keselamatan telah disiarkan ke grup orang tua'
    ]
  },
  {
    idPanduan: 'MIT-09',
    fase: 'Setelah',
    kategoriLokasi: 'Tempat Umum',
    judul: 'Menuju Titik Kumpul & Waspada Gempa Susulan',
    ringkasan: 'Ikuti arahan petugas evakuasi dan hindari bangunan yang tampak retak atau miring.',
    icon: 'map',
    kontenLangkah: [
      'Buka menu "Peta Titik Kumpul Aman" di aplikasi untuk menemukan assembly point terdekat di Jawa Tengah.',
      'Bantu kelompok rentan (anak-anak, ibu hamil, lansia, penyandang disabilitas) menuju lokasi aman.',
      'Jangan memasuki kembali bangunan yang mengalami kerusakan struktur sebelum dinyatakan aman oleh petugas berwenang.',
      'Hindari menyebarkan berita hoaks; gunakan data resmi BMKG di menu Informasi Gempa.'
    ],
    checklist: [
      'Berada di titik kumpul aman jauh dari bangunan retak',
      'Mengikuti arahan petugas BPBD / relawan setempat',
      'Hanya merujuk informasi resmi BMKG'
    ]
  }
];

window.NOMOR_DARURAT_RESMI = [
  { nama: 'Layanan Darurat Nasional / Semarang', nomor: '112', keterangan: 'Bebas pulsa 24 jam (Darurat Umum & Bencana)' },
  { nama: 'Ambulans / Kemenkes PSC', nomor: '119', keterangan: 'Pertolongan medis gawat darurat' },
  { nama: 'BASARNAS (SAR Nasional)', nomor: '115', keterangan: 'Pencarian dan pertolongan korban bencana' },
  { nama: 'Pemadam Kebakaran (Damkar)', nomor: '113', keterangan: 'Kebakaran & penyelamatan darurat' },
  { nama: 'Kepolisian RI', nomor: '110', keterangan: 'Keamanan & bantuan darurat kepolisian' },
  { nama: 'BPBD Provinsi Jawa Tengah', nomor: '(024) 3519904', keterangan: 'Pusdalops Penanggulangan Bencana Jateng' },
  { nama: 'BMKG Pusat / Stasiun Geofisika Banjarnegara', nomor: '196', keterangan: 'Call Center resmi BMKG' }
];
