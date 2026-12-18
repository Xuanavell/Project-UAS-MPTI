/**
 * EdukasiController — UC-05 Melihat Materi Edukasi Ramah Anak (SKPL-F005)
 * Metode: getDaftarModulAnak(), getKontenModul(), narasi audio & kuis simulasi interaktif.
 */
window.EdukasiController = (() => {
  function getDaftarModulAnak(jenjangUsia = 'Semua', tipeMedia = 'Semua') {
    const list = window.MATERI_EDUKASI_DATA || [];
    const offlineIds = window.LocalDB.get('edukasiOffline', []);
    return list
      .filter((m) => {
        if (jenjangUsia !== 'Semua' && m.jenjangUsia !== jenjangUsia) return false;
        if (tipeMedia !== 'Semua' && m.tipeMedia !== tipeMedia) return false;
        return true;
      })
      .map((m) => ({ ...m, tersimpanOffline: offlineIds.includes(m.idMateri) }));
  }

  function getKontenModul(idMateri) {
    const found = (window.MATERI_EDUKASI_DATA || []).find((m) => m.idMateri === idMateri);
    if (!found) return null;
    const offlineIds = window.LocalDB.get('edukasiOffline', []);
    return { ...found, tersimpanOffline: offlineIds.includes(found.idMateri) };
  }

  function toggleUnduhOffline(idMateri) {
    const offlineIds = window.LocalDB.get('edukasiOffline', []);
    const exists = offlineIds.includes(idMateri);
    const updated = exists ? offlineIds.filter((id) => id !== idMateri) : [...offlineIds, idMateri];
    window.LocalDB.set('edukasiOffline', updated);
    return !exists;
  }

  function bacaNarasiAudio(teks) {
    if (!('speechSynthesis' in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(teks);
      utter.lang = 'id-ID';
      utter.rate = 0.95;
      utter.pitch = 1.05;
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  function hentikanNarasiAudio() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function simpanSkorKuis(skor, total) {
    const data = {
      skor,
      total,
      persen: Math.round((skor / total) * 100),
      waktu: new Date().toLocaleString('id-ID')
    };
    window.LocalDB.set('kuisSkor', data);
    return data;
  }

  function getSkorKuis() {
    return window.LocalDB.get('kuisSkor', null);
  }

  return {
    getDaftarModulAnak,
    getKontenModul,
    toggleUnduhOffline,
    bacaNarasiAudio,
    hentikanNarasiAudio,
    simpanSkorKuis,
    getSkorKuis
  };
})();
