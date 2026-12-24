/**
 * Materi Edukasi Ramah Anak (UC-05)
 * Dikelompokkan berdasarkan jenjang usia (PAUD/TK, SD) dan tipe media (Komik/Cerita, Infografis, Kuis Simulasi).
 */
window.MATERI_EDUKASI_DATA = [
  {
    idMateri: 'EDU-01',
    judulModul: 'Petualangan Bima & Rara: Jurus Kura-Kura Saat Gempa',
    jenjangUsia: 'PAUD/TK',
    tipeMedia: 'Komik/Cerita',
    durasi: '4 menit',
    warnaTema: '#f59e0b',
    deskripsi: 'Cerita bergambar interaktif dengan bahasa sederhana untuk melatih anak usia dini melindungi kepala saat bumi bergoyang.',
    slides: [
      {
        judul: 'Halaman 1 — Bumi Bergoyang!',
        narasi: 'Suatu pagi di kelas TK Bintang, tiba-tiba lantai terasa bergoyang: "Grr... grr...!" Lampu gantung ikut berayun. Bima dan Rara tidak menangis karena Ibu Guru sudah mengajari Jurus Kura-Kura!',
        pesanKunci: 'Ingat: Tetap tenang dan dengarkan suara Ibu/Bapak Guru atau Ayah/Ibu.',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#fef3c7"/>
          <rect y="148" width="360" height="52" fill="#fde68a"/>
          <line x1="180" y1="0" x2="195" y2="42" stroke="#78350f" stroke-width="4"/>
          <circle cx="198" cy="48" r="14" fill="#fbbf24" stroke="#b45309" stroke-width="3"/>
          <path d="M160 40 Q170 30 180 40 M210 38 Q220 28 230 38" fill="none" stroke="#d97706" stroke-width="3" stroke-linecap="round"/>
          <rect x="45" y="105" width="90" height="55" rx="6" fill="#92400e"/>
          <rect x="53" y="115" width="74" height="45" fill="#fef3c7"/>
          <circle cx="245" cy="108" r="22" fill="#fed7aa" stroke="#7c2d12" stroke-width="3"/>
          <circle cx="238" cy="105" r="3" fill="#1e293b"/><circle cx="252" cy="105" r="3" fill="#1e293b"/>
          <path d="M239 117 Q245 123 251 117" fill="none" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="227" y="130" width="36" height="36" rx="10" fill="#2563eb"/>
          <text x="180" y="186" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="bold" fill="#92400e">"Bumi bergoyang! Ayo pakai Jurus Kura-Kura!"</text>
        </svg>`
      },
      {
        judul: 'Halaman 2 — Merunduk Seperti Kura-Kura',
        narasi: 'Bima segera merunduk di bawah meja yang kuat. Kedua tangannya menutup kepala dan leher rapat-rapat, persis seperti kura-kura yang masuk ke dalam tempurungnya yang kuat!',
        pesanKunci: '1. Merunduk (Drop) • 2. Masuk bawah meja (Cover) • 3. Pegang kaki meja (Hold On)',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#dbeafe"/>
          <rect y="152" width="360" height="48" fill="#bfdbfe"/>
          <rect x="75" y="72" width="210" height="16" rx="6" fill="#92400e"/>
          <rect x="85" y="88" width="14" height="72" fill="#78350f"/>
          <rect x="261" y="88" width="14" height="72" fill="#78350f"/>
          <ellipse cx="180" cy="136" rx="46" ry="24" fill="#16a34a" stroke="#14532d" stroke-width="3"/>
          <circle cx="145" cy="138" r="16" fill="#fed7aa" stroke="#7c2d12" stroke-width="2.5"/>
          <path d="M135 124 Q145 112 158 124" fill="none" stroke="#ea580c" stroke-width="5" stroke-linecap="round"/>
          <text x="180" y="45" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold" fill="#1e3a8a">MERUNDUK • BERLINDUNG • BERPEGANGAN</text>
          <text x="180" y="186" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#1e40af">Lindungi kepala sampai guncangan berhenti!</text>
        </svg>`
      },
      {
        judul: 'Halaman 3 — Berbaris Rapi ke Lapangan',
        narasi: 'Hore! Guncangan sudah berhenti. Ibu Guru meniup peluit dan mengajak Bima, Rara, dan teman-teman berjalan rapi ke lapangan terbuka. Tidak boleh lari, tidak boleh dorong-dorongan!',
        pesanKunci: 'Keluar dengan tertib ke lapangan terbuka yang jauh dari bangunan dan pohon besar.',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#dcfce7"/>
          <circle cx="305" cy="42" r="22" fill="#fde047"/>
          <rect y="138" width="360" height="62" fill="#86efac"/>
          <rect x="242" y="72" width="84" height="36" rx="8" fill="#15803d"/>
          <text x="284" y="95" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#ffffff">TITIK KUMPUL</text>
          <rect x="280" y="108" width="8" height="44" fill="#166534"/>
          <circle cx="95" cy="112" r="14" fill="#fed7aa"/><rect x="85" y="126" width="20" height="26" rx="6" fill="#ef4444"/>
          <circle cx="145" cy="112" r="14" fill="#fed7aa"/><rect x="135" y="126" width="20" height="26" rx="6" fill="#3b82f6"/>
          <circle cx="195" cy="106" r="17" fill="#fed7aa"/><rect x="182" y="123" width="26" height="32" rx="7" fill="#7c3aed"/>
          <text x="180" y="184" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#166534">Berjalan rapi bersama Guru ke Titik Kumpul Aman!</text>
        </svg>`
      }
    ]
  },
  {
    idMateri: 'EDU-02',
    judulModul: 'Komik Siaga SD: Jangan Panik Saat Bel Gempa Berbunyi!',
    jenjangUsia: 'SD',
    tipeMedia: 'Komik/Cerita',
    durasi: '5 menit',
    warnaTema: '#2563eb',
    deskripsi: 'Panduan bergambar bagi siswa SD tentang langkah tepat di kelas, cara menghindari kaca/rak, dan prinsip 3T saat evakuasi.',
    slides: [
      {
        judul: 'Panel 1 — Peringatan Dini Masuk di Ponsel Guru',
        narasi: 'Saat pelajaran IPA di SD Negeri Semarang, ponsel Pak Guru berbunyi dari aplikasi SiagaGempa BMKG! Pak Guru langsung berseru tenang agar seluruh siswa bersiap melindungi diri.',
        pesanKunci: 'Siswa SD tidak membawa ponsel, jadi selalu perhatikan arahan Guru dengan cepat.',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#eff6ff"/>
          <rect x="28" y="24" width="150" height="90" rx="8" fill="#166534" stroke="#92400e" stroke-width="5"/>
          <text x="103" y="62" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">SIAGA GEMPA</text>
          <text x="103" y="84" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#bbf7d0">Jawa Tengah</text>
          <rect x="235" y="42" width="68" height="112" rx="12" fill="#0f172a"/>
          <rect x="242" y="54" width="54" height="84" rx="6" fill="#ef4444"/>
          <text x="269" y="92" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#ffffff">ALERT!</text>
          <text x="269" y="108" text-anchor="middle" font-family="sans-serif" font-size="9" fill="#fef08a">M 5.4 BMKG</text>
          <text x="180" y="182" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">Peringatan cepat membantu guru melindungi seluruh kelas!</text>
        </svg>`
      },
      {
        judul: 'Panel 2 — Lindungi Kepala dengan Tas atau Buku',
        narasi: 'Jika tidak ada meja di dekatmu, gunakan tas sekolah atau buku tebal untuk melindungi kepala dan leher. Jauhi jendela kaca, papan tulis gantung, dan lemari buku yang mudah roboh.',
        pesanKunci: 'Kepala adalah bagian terpenting yang harus selalu dilindungi.',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#fef2f2"/>
          <rect x="30" y="26" width="84" height="104" rx="6" fill="#bae6fd" stroke="#0284c7" stroke-width="4"/>
          <line x1="30" y1="26" x2="114" y2="130" stroke="#ef4444" stroke-width="5"/>
          <line x1="114" y1="26" x2="30" y2="130" stroke="#ef4444" stroke-width="5"/>
          <text x="72" y="150" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#dc2626">Jauhi Kaca!</text>
          <rect x="200" y="55" width="90" height="44" rx="12" fill="#f97316" stroke="#9a3412" stroke-width="3"/>
          <circle cx="245" cy="118" r="22" fill="#fed7aa" stroke="#7c2d12" stroke-width="3"/>
          <text x="245" y="81" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#ffffff">TAS SEKOLAH</text>
          <text x="245" y="160" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="bold" fill="#15803d">Lindungi Kepala!</text>
        </svg>`
      },
      {
        judul: 'Panel 3 — Prinsip 3T & Kabar Aman ke Orang Tua',
        narasi: 'Saat keluar kelas menuju titik kumpul, ingat prinsip 3T: Tidak berlari, Tidak mendorong teman, dan Tidak kembali ke kelas mengambil barang. Di lapangan, Pak Guru langsung menekan tombol "Saya Aman" agar Ayah dan Ibu di rumah lega!',
        pesanKunci: 'Nyawa lebih berharga daripada tas atau mainan. Tunggu di titik kumpul bersama guru.',
        svg: `<svg viewBox="0 0 360 200" xmlns="http://www.w3.org/2000/svg">
          <rect width="360" height="200" rx="16" fill="#ecfdf5"/>
          <rect x="28" y="30" width="92" height="90" rx="12" fill="#ffffff" stroke="#10b981" stroke-width="3"/>
          <text x="74" y="64" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#059669">T1</text>
          <text x="74" y="92" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#065f46">Tidak Berlari</text>
          <rect x="134" y="30" width="92" height="90" rx="12" fill="#ffffff" stroke="#10b981" stroke-width="3"/>
          <text x="180" y="64" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#059669">T2</text>
          <text x="180" y="92" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#065f46">Tidak Mendorong</text>
          <rect x="240" y="30" width="92" height="90" rx="12" fill="#ffffff" stroke="#10b981" stroke-width="3"/>
          <text x="286" y="64" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="bold" fill="#059669">T3</text>
          <text x="286" y="92" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="bold" fill="#065f46">Tidak Kembali</text>
          <rect x="70" y="138" width="220" height="36" rx="18" fill="#10b981"/>
          <text x="180" y="161" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#ffffff">✓ Guru Kirim Status "Saya Aman"</text>
        </svg>`
      }
    ]
  },
  {
    idMateri: 'EDU-03',
    judulModul: 'Poster Infografis: Isi Tas Siaga Anak & Keluarga',
    jenjangUsia: 'PAUD/TK',
    tipeMedia: 'Infografis',
    durasi: '3 menit',
    warnaTema: '#10b981',
    deskripsi: 'Infografis warna-warni yang mudah dicetak atau ditampilkan guru/orang tua untuk mengenalkan perlengkapan siaga bencana.',
    infografis: [
      { ikon: 'droplet', judul: 'Air Minum & Biskuit', detail: 'Bekal air minum bersih dan makanan ringan sebagai sumber tenaga di titik kumpul.' },
      { ikon: 'sun', judul: 'Senter & Peluit', detail: 'Senter untuk penerangan saat gelap dan peluit untuk memanggil bantuan tanpa berteriak.' },
      { ikon: 'heart', judul: 'Kotak P3K Mini', detail: 'Berisi plester luka, cairan antiseptik, perban, serta obat pribadi anak.' },
      { ikon: 'idCard', judul: 'Kartu Identitas Anak', detail: 'Berisi nama anak dan nomor telepon orang tua agar petugas mudah menghubungi keluarga.' },
      { ikon: 'shield', judul: 'Masker & Jas Hujan', detail: 'Melindungi pernapasan dari debu reruntuhan serta menjaga tubuh saat hujan.' },
      { ikon: 'briefcase', judul: 'Perlengkapan Pribadi', detail: 'Pakaian ganti ringan dan satu benda penenang agar anak tetap merasa nyaman.' }
    ]
  },
  {
    idMateri: 'EDU-04',
    judulModul: 'Infografis SD: Kenali Skala Intensitas Gempa (MMI)',
    jenjangUsia: 'SD',
    tipeMedia: 'Infografis',
    durasi: '4 menit',
    warnaTema: '#7c3aed',
    deskripsi: 'Mengenal arti skala MMI BMKG dari guncangan ringan hingga kuat dengan perumpamaan yang mudah dipahami siswa SD.',
    infografis: [
      { ikon: 'activity', level: 'low', judul: 'MMI I – II (Sangat Ringan)', detail: 'Hampir tidak terasa atau hanya dirasakan sebagian orang saat duduk diam.' },
      { ikon: 'activity', level: 'med', judul: 'MMI III – IV (Ringan – Sedang)', detail: 'Terasa di dalam rumah seperti truk besar melintas, jendela dan lampu gantung bergetar.' },
      { ikon: 'alertTriangle', level: 'warn', judul: 'MMI V – VI (Agak Kuat – Kuat)', detail: 'Dirasakan hampir semua orang, barang ringan jatuh, segera berlindung di kolong meja.' },
      { ikon: 'alertTriangle', level: 'high', judul: 'MMI VII+ (Sangat Kuat)', detail: 'Sulit berdiri tegak, dinding bisa retak. Berlindung penuh lalu segera evakuasi ke titik kumpul.' }
    ]
  },
  {
    idMateri: 'EDU-05',
    judulModul: 'Kuis Simulasi Pahlawan Siaga Gempa',
    jenjangUsia: 'SD',
    tipeMedia: 'Kuis Simulasi',
    durasi: '5 menit',
    warnaTema: '#ec4899',
    deskripsi: 'Uji pemahaman anak dengan 5 skenario simulasi gempa interaktif! Dapatkan lencana Bintang Pahlawan Siaga.',
    kuis: [
      {
        pertanyaan: 'Saat sedang belajar di kelas, tiba-tiba terjadi gempa bumi. Apa hal PERTAMA yang harus kamu lakukan?',
        opsi: [
          'Langsung berlari kencang keluar kelas sambil mendorong teman',
          'Merunduk, masuk ke kolong meja yang kokoh, lindungi kepala & pegang kaki meja',
          'Berdiri di dekat jendela kaca untuk melihat keadaan di luar'
        ],
        jawabanBenar: 1,
        penjelasan: 'Benar! Teknik Drop–Cover–Hold On (Merunduk, Berlindung di kolong meja, Berpegangan) melindungi kepala dari benda jatuh.'
      },
      {
        pertanyaan: 'Ketika guncangan sudah berhenti dan guru mengajak ke titik kumpul, tas sekolahmu tertinggal di kelas. Apa yang harus dilakukan?',
        opsi: [
          'Tetap ikut barisan keluar kelas tanpa kembali mengambil tas',
          'Kembali sendirian ke kelas untuk mengambil tas dan kotak pensil',
          'Bersembunyi di kamar mandi sekolah'
        ],
        jawabanBenar: 0,
        penjelasan: 'Tepat! Ingat prinsip 3T: Tidak berlari, Tidak mendorong, dan Tidak kembali mengambil barang karena gempa susulan bisa terjadi.'
      },
      {
        pertanyaan: 'Manakah benda di dalam Tas Siaga Bencana yang sangat berguna untuk memanggil pertolongan saat gelap atau tertutup debu?',
        opsi: [
          'Bola basket',
          'Peluit dan senter',
          'Gelas kaca'
        ],
        jawabanBenar: 1,
        penjelasan: 'Hebat! Peluit menghemat tenaga daripada berteriak, dan senter membantu melihat di tempat gelap.'
      },
      {
        pertanyaan: 'Jika gempa terjadi saat kamu sedang bermain di lapangan terbuka luar ruangan, ke mana kamu harus bergerak?',
        opsi: [
          'Berteduh tepat di bawah pohon besar atau tiang listrik',
          'Berlari masuk ke dalam gedung terdekat',
          'Tetap di area terbuka yang jauh dari bangunan, pohon tinggi, dan tiang listrik'
        ],
        jawabanBenar: 2,
        penjelasan: 'Mantap! Area terbuka yang jauh dari tiang listrik, pohon, dan bangunan adalah tempat paling aman saat di luar ruangan.'
      },
      {
        pertanyaan: 'Setelah tiba dengan selamat di Titik Kumpul Aman, apa fungsi tombol "Saya Aman" pada aplikasi SiagaGempa milik Guru atau Orang Tua?',
        opsi: [
          'Untuk memprediksi kapan gempa berikutnya akan terjadi',
          'Untuk mengirim kabar keselamatan dan lokasi GPS ke keluarga atau sekolah',
          'Untuk bermain game online'
        ],
        jawabanBenar: 1,
        penjelasan: 'Benar sekali! Tombol "Saya Aman" segera mengabari keluarga dan sekolah beserta lokasi aman tanpa membebani jaringan telepon.'
      }
    ]
  }
];
