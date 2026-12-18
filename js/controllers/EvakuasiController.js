/**
 * EvakuasiController — UC-03 Melihat Peta Titik Kumpul Aman (SKPL-F003)
 * + Pengelolaan Data Titik Kumpul Wilayah Pilot Jawa Tengah (Admin/BMKG, Tabel 2 SKPL)
 */
window.EvakuasiController = (() => {
  function getSemuaTitik() {
    const raw = window.LocalDB.get('titikKumpul', window.TITIK_KUMPUL_DEFAULT || []);
    return raw.map((item) => new window.Models.TitikKumpulAman(item));
  }

  function getTitikKumpulTerdekat(userLat, userLng, { kabKota = 'Semua', kategori = 'Semua', kataKunci = '' } = {}) {
    const q = kataKunci.trim().toLowerCase();
    return getSemuaTitik()
      .map((tk) => {
        const rute = tk.hitungJarakRute(userLat, userLng);
        return { ...tk, ...rute };
      })
      .filter((tk) => {
        if (kabKota !== 'Semua' && tk.kabKota !== kabKota) return false;
        if (kategori !== 'Semua' && tk.kategori !== kategori) return false;
        if (
          q &&
          !tk.namaLokasi.toLowerCase().includes(q) &&
          !tk.kabKota.toLowerCase().includes(q) &&
          !tk.alamat.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.jarakKm - b.jarakKm);
  }

  function getDaftarKabKota() {
    const set = new Set(getSemuaTitik().map((t) => t.kabKota));
    return ['Semua', ...Array.from(set).sort()];
  }

  function tambahTitikKumpul(payload) {
    const list = window.LocalDB.get('titikKumpul', []);
    const baru = {
      idTitik: 'TK-JTG-' + String(list.length + 1).padStart(2, '0'),
      namaLokasi: payload.namaLokasi.trim(),
      kabKota: payload.kabKota.trim(),
      alamat: payload.alamat.trim(),
      latitude: parseFloat(payload.latitude),
      longitude: parseFloat(payload.longitude),
      kapasitas: parseInt(payload.kapasitas, 10) || 1000,
      kategori: payload.kategori || 'Lapangan Terbuka',
      fasilitas: payload.fasilitas && payload.fasilitas.length ? payload.fasilitas : ['P3K / Posko', 'Akses Ambulans'],
      terverifikasi: true
    };
    list.unshift(baru);
    window.LocalDB.set('titikKumpul', list);
    return baru;
  }

  function hapusTitikKumpul(idTitik) {
    const list = window.LocalDB.get('titikKumpul', []).filter((t) => t.idTitik !== idTitik);
    window.LocalDB.set('titikKumpul', list);
    return list;
  }

  function resetDataDefault() {
    window.LocalDB.set('titikKumpul', window.TITIK_KUMPUL_DEFAULT || []);
    return window.TITIK_KUMPUL_DEFAULT || [];
  }

  return {
    getSemuaTitik,
    getTitikKumpulTerdekat,
    getDaftarKabKota,
    tambahTitikKumpul,
    hapusTitikKumpul,
    resetDataDefault
  };
})();
