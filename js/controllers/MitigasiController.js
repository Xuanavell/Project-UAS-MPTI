/**
 * MitigasiController — UC-04 Melihat Panduan Mitigasi Gempa (SKPL-F004)
 * Terstruktur dalam 3 fase (Sebelum, Saat, Setelah) & 3 lokasi (Rumah, Sekolah, Tempat Umum).
 * Dapat diakses 100% secara offline.
 */
window.MitigasiController = (() => {
  function getDetailPanduan(fase = 'Semua', kategoriLokasi = 'Semua') {
    const all = window.PANDUAN_MITIGASI_DATA || [];
    return all.filter((item) => {
      if (fase !== 'Semua' && item.fase !== fase) return false;
      if (kategoriLokasi !== 'Semua' && item.kategoriLokasi !== kategoriLokasi) return false;
      return true;
    });
  }

  function getChecklistState() {
    return window.LocalDB.get('mitigasiChecklist', {});
  }

  function toggleChecklist(idPanduan, index) {
    const state = getChecklistState();
    const key = `${idPanduan}_${index}`;
    state[key] = !state[key];
    window.LocalDB.set('mitigasiChecklist', state);
    return state;
  }

  function getNomorDarurat() {
    return window.NOMOR_DARURAT_RESMI || [];
  }

  return {
    getDetailPanduan,
    getChecklistState,
    toggleChecklist,
    getNomorDarurat
  };
})();
