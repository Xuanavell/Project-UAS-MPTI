/**
 * ProfilController — UC-06 Memilih Mode Pengguna (SKPL-F006)
 * Mengelola profil, 3 Mode Pengguna (Masyarakat Umum, Guru/Sekolah, Orang Tua),
 * preferensi radius & batas magnitudo, lokasi GPS, serta daftar kontak darurat.
 */
window.ProfilController = (() => {
  const KOTA_PRESET_JATENG = [
    { nama: 'Kota Semarang (UDINUS)', lat: -6.9826, lng: 110.4091 },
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
      lokasiLabel: `${nama} (Lokasi Terpilih)`
    });
  }

  function deteksiGPS() {
    return new Promise((resolve) => {
      if (!('geolocation' in navigator)) {
        resolve({ ok: false, pesan: 'Browser tidak mendukung GPS. Menggunakan lokasi Jawa Tengah tersimpan.' });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Math.round(pos.coords.latitude * 10000) / 10000;
          const lng = Math.round(pos.coords.longitude * 10000) / 10000;
          const user = updateProfil({
            latitude: lat,
            longitude: lng,
            lokasiLabel: `GPS Aktual (${lat}, ${lng})`,
            izinLokasi: true
          });
          resolve({ ok: true, user, pesan: `Lokasi GPS diperbarui: ${lat}, ${lng}` });
        },
        () => {
          resolve({
            ok: false,
            pesan: 'Izin GPS ditolak atau tidak tersedia. Tetap menggunakan koordinat Jawa Tengah yang dipilih.'
          });
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });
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
    mintaIzinNotifikasi,
    getKontakDarurat,
    tambahKontakDarurat,
    hapusKontakDarurat
  };
})();
