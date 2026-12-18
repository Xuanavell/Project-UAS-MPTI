/**
 * GempaController — UC-01 Melihat Informasi Gempa (SKPL-F001)
 * Metode: getDaftarGempaTerkini(), getDetailGempa()
 */
window.GempaController = (() => {
  let daftarGempa = [];
  let gempaUtama = null;
  let sumberTerakhir = '-';
  let latensiTerakhir = 0;

  async function getDaftarGempaTerkini(isSimulatedOffline = false) {
    const res = await window.Models.BMKG_IntegrationService.tarikDataGempaTerkini(isSimulatedOffline);
    gempaUtama = res.utama;
    daftarGempa = res.riwayat;
    sumberTerakhir = res.sumber;
    latensiTerakhir = res.latensiMs;
    return {
      utama: gempaUtama,
      riwayat: daftarGempa,
      sumber: sumberTerakhir,
      latensiMs: latensiTerakhir
    };
  }

  function tambahkanGempaSimulasi(gempaObj) {
    gempaUtama = gempaObj;
    daftarGempa = [gempaObj, ...daftarGempa.filter((g) => g.idGempa !== gempaObj.idGempa)];
    window.Models.InformasiGempa.simpanCacheLokal(daftarGempa);
    return daftarGempa;
  }

  function getDetailGempa(idGempa) {
    return daftarGempa.find((g) => g.idGempa === idGempa) || gempaUtama;
  }

  function getCachedState() {
    return { utama: gempaUtama, riwayat: daftarGempa, sumber: sumberTerakhir, latensiMs: latensiTerakhir };
  }

  return {
    getDaftarGempaTerkini,
    tambahkanGempaSimulasi,
    getDetailGempa,
    getCachedState
  };
})();
