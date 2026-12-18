/**
 * SafetyController — UC-07 Mengirim Konfirmasi Keselamatan ('Saya Aman') (SKPL-F007)
 * Metode: buatLaporanAman(), simpanOutboxOffline(), sinkronkanOutbox()
 */
window.SafetyController = (() => {
  function buatLaporanAman({ catatan, penerimaIds = [], isSimulatedOffline = false }) {
    const user = window.ProfilController.getPengguna();
    const semuaKontak = window.ProfilController.getKontakDarurat();
    const penerimaTerpilih =
      penerimaIds.length > 0
        ? semuaKontak.filter((k) => penerimaIds.includes(k.id))
        : semuaKontak;

    const isOffline = isSimulatedOffline || !navigator.onLine;
    const laporan = new window.Models.KonfirmasiKeselamatan({
      idPengguna: user.idPengguna,
      namaPengguna: user.nama,
      modePengguna: user.modePengguna,
      lokasiLat: user.latitude,
      lokasiLng: user.longitude,
      lokasiLabel: user.lokasiLabel,
      catatan:
        catatan && catatan.trim()
          ? catatan.trim()
          : user.modePengguna === 'Guru/Sekolah'
          ? 'Seluruh siswa dan guru dalam kondisi aman di titik kumpul sekolah.'
          : 'Saya dan keluarga dalam kondisi aman setelah gempa.',
      penerima: penerimaTerpilih.map((k) => `${k.nama} (${k.telepon})`),
      terkirim: !isOffline
    });

    if (isOffline) {
      laporan.simpanOutboxOffline();
      return {
        status: 'outbox',
        laporan,
        pesan:
          'Koneksi sedang luring. Konfirmasi "Saya Aman" disimpan ke Outbox Offline dan akan otomatis disiarkan saat jaringan pulih.'
      };
    }

    const list = window.LocalDB.get('konfirmasiKeselamatan', []);
    list.unshift(laporan);
    window.LocalDB.set('konfirmasiKeselamatan', list.slice(0, 30));

    return {
      status: 'terkirim',
      laporan,
      pesan: `Konfirmasi "Saya Aman" berhasil dikirim ke ${laporan.penerima.length} kontak darurat terpilih beserta koordinat GPS (${user.latitude}, ${user.longitude}).`
    };
  }

  function sinkronkanOutbox() {
    const list = window.LocalDB.get('konfirmasiKeselamatan', []);
    let syncedCount = 0;
    const updated = list.map((item) => {
      if (!item.terkirim) {
        syncedCount += 1;
        return {
          ...item,
          terkirim: true,
          waktuSinkron: new Date().toLocaleTimeString('id-ID') + ' WIB'
        };
      }
      return item;
    });
    if (syncedCount > 0) {
      window.LocalDB.set('konfirmasiKeselamatan', updated);
    }
    return syncedCount;
  }

  function getRiwayatLaporan() {
    return window.LocalDB.get('konfirmasiKeselamatan', []);
  }

  function getJumlahOutbox() {
    return getRiwayatLaporan().filter((l) => !l.terkirim).length;
  }

  return {
    buatLaporanAman,
    sinkronkanOutbox,
    getRiwayatLaporan,
    getJumlahOutbox
  };
})();
