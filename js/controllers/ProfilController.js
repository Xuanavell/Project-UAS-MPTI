/**
 * ProfilController — UC-06 Memilih Mode Pengguna (SKPL-F006)
 * Mengelola profil, 3 Mode Pengguna (Masyarakat Umum, Guru/Sekolah, Orang Tua),
 * auto-detect lokasi (GPS + Reverse Geocoding + fallback IP), batas magnitudo, & kontak darurat.
 */
window.ProfilController = (() => {
  const KOTA_PRESET_JATENG = [
    { nama: 'Kota Semarang', lat: -6.9932, lng: 110.4203 },
    { nama: 'Kota Surakarta (Solo)', lat: -7.5666, lng: 110.8167 },
    { nama: 'Kota Magelang', lat: -7.4797, lng: 110.2177 },
    { nama: 'Kota Salatiga', lat: -7.3305, lng: 110.5042 },
    { nama: 'Kab. Cilacap', lat: -7.7279, lng: 109.0080 },
    { nama: 'Kab. Banyumas (Purwokerto)', lat: -7.4244, lng: 109.2302 },
    { nama: 'Kota Pekalongan', lat: -6.8898, lng: 109.6746 },
    { nama: 'Kota Tegal', lat: -6.8694, lng: 109.1402 },
    { nama: 'Kab. Kudus', lat: -6.8048, lng: 110.8405 },
    { nama: 'Kab. Kebumen', lat: -7.6708, lng: 109.6545 }
  ];

  function getPengguna() {
    return window.LocalDB.get('pengguna');
  }

  function simpanModePengguna(jenisMode) {
    const validModes = ['Masyarakat Umum', 'Guru/Sekolah', 'Orang Tua'];
    if (!validModes.includes(jenisMode)) return getPengguna();
    const user = getPengguna();
    user.modePengguna = jenisMode;
    user.sudahOnboarding = true;
    return window.LocalDB.set('pengguna', user);
  }

  function updateProfil(patch) {
    const user = { ...getPengguna(), ...patch };
    return window.LocalDB.set('pengguna', user);
  }

  function setLokasiKota(nama, lat, lng) {
    return updateProfil({
      latitude: lat,
      longitude: lng,
      lokasiLabel: `${nama}, Jawa Tengah`,
      lokasiManual: true
    });
  }

  async function reverseGeocodeLabel(lat, lng) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&zoom=13&accept-language=id`,
        { signal: ctrl.signal }
      );
      clearTimeout(t);
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data && data.address ? data.address : {};
      const kec = addr.suburb || addr.village || addr.town || addr.city_district || '';
      const kota = addr.city || addr.county || addr.municipality || '';
      const prov = addr.state || '';
      const parts = [kec, kota, prov].filter(Boolean);
      if (parts.length > 0) {
        return parts.slice(0, 2).join(', ');
      }
    } catch {
      // gunakan label koordinat jika reverse geocode gagal
    }
    return null;
  }

  async function deteksiLokasiViaIP() {
    const endpoints = [
      async () => {
        const res = await fetch('https://ipwho.is/');
        if (!res.ok) return null;
        const d = await res.json();
        if (d && d.success && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          const label = [d.city, d.region].filter(Boolean).join(', ') || 'Lokasi Terdeteksi Otomatis';
          return { lat: d.latitude, lng: d.longitude, label };
        }
        return null;
      },
      async () => {
        const res = await fetch('https://ipapi.co/json/');
        if (!res.ok) return null;
        const d = await res.json();
        if (d && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          const label = [d.city, d.region].filter(Boolean).join(', ') || 'Lokasi Terdeteksi Otomatis';
          return { lat: d.latitude, lng: d.longitude, label };
        }
        return null;
      }
    ];

    for (const fn of endpoints) {
      try {
        const found = await fn();
        if (found) {
          const lat = Math.round(found.lat * 10000) / 10000;
          const lng = Math.round(found.lng * 10000) / 10000;
          const user = updateProfil({
            latitude: lat,
            longitude: lng,
            lokasiLabel: `${found.label} (Otomatis)`,
            lokasiManual: false,
            izinLokasi: true
          });
          return { ok: true, sumber: 'ip', user, pesan: `Lokasi terdeteksi otomatis: ${found.label}` };
        }
      } catch {
        // lanjut endpoint berikutnya
      }
    }
    return null;
  }

  function deteksiGPSBrowser(timeoutMs = 5500) {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = Math.round(pos.coords.latitude * 10000) / 10000;
          const lng = Math.round(pos.coords.longitude * 10000) / 10000;
          const readable = await reverseGeocodeLabel(lat, lng);
          const lokasiLabel = readable ? `${readable} (GPS)` : `GPS (${lat}, ${lng})`;
          const user = updateProfil({
            latitude: lat,
            longitude: lng,
            lokasiLabel,
            lokasiManual: false,
            izinLokasi: true
          });
          resolve({ ok: true, sumber: 'gps', user, pesan: `Lokasi GPS terdeteksi: ${lokasiLabel}` });
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
      );
    });
  }

  async function deteksiGPS() {
    // Lapis 1: GPS perangkat (paling akurat)
    const gpsRes = await deteksiGPSBrowser(6000);
    if (gpsRes && gpsRes.ok) return gpsRes;

    // Lapis 2: Fallback deteksi otomatis via jaringan/IP (berguna bila GPS ditolak/dibatasi iframe)
    if (navigator.onLine) {
      const ipRes = await deteksiLokasiViaIP();
      if (ipRes && ipRes.ok) return ipRes;
    }

    return {
      ok: false,
      pesan: 'Lokasi otomatis belum dapat diakses. Menggunakan lokasi tersimpan saat ini.'
    };
  }

  async function autoDeteksiLokasiAwal() {
    const user = getPengguna();
    // Jika pengguna sudah memilih kota secara manual, hormati pilihan manualnya
    if (user && user.lokasiManual) return { ok: false, skipped: true };
    return deteksiGPS();
  }

  async function mintaIzinNotifikasi() {
    if (!('Notification' in window)) {
      return { granted: false, pesan: 'Browser tidak mendukung Web Push Notification.' };
    }
    try {
      const perm = await Notification.requestPermission();
      const granted = perm === 'granted';
      updateProfil({ izinNotifikasi: granted });
      return {
        granted,
        pesan: granted
          ? 'Izin Web Push Notification aktif (FCM siap menerima peringatan).'
          : 'Izin notifikasi belum diaktifkan. Pop-up alarm dalam aplikasi tetap aktif.'
      };
    } catch {
      return { granted: false, pesan: 'Izin notifikasi browser tidak dapat diminta pada protokol ini.' };
    }
  }

  function getKontakDarurat() {
    return window.LocalDB.get('kontakDarurat', []);
  }

  function tambahKontakDarurat({ nama, hubungan, telepon, grup }) {
    const list = getKontakDarurat();
    const baru = {
      id: 'KT-' + Date.now().toString(36).toUpperCase(),
      nama: nama.trim(),
      hubungan: hubungan.trim() || 'Keluarga',
      telepon: telepon.trim(),
      grup: grup || 'Keluarga'
    };
    list.unshift(baru);
    window.LocalDB.set('kontakDarurat', list);
    return baru;
  }

  function hapusKontakDarurat(id) {
    const list = getKontakDarurat().filter((c) => c.id !== id);
    window.LocalDB.set('kontakDarurat', list);
    return list;
  }

  return {
    KOTA_PRESET_JATENG,
    getPengguna,
    simpanModePengguna,
    updateProfil,
    setLokasiKota,
    deteksiGPS,
    autoDeteksiLokasiAwal,
    mintaIzinNotifikasi,
    getKontakDarurat,
    tambahKontakDarurat,
    hapusKontakDarurat
  };
})();
