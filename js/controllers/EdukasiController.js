/**
 * EdukasiController — UC-05 Melihat Materi Edukasi Ramah Anak (SKPL-F005)
 * Metode: getDaftarModulAnak(), getKontenModul(), narasi audio natural & kuis simulasi interaktif.
 */
window.EdukasiController = (() => {
  let cachedVoices = [];
  let isSpeaking = false;
  let speakSessionId = 0;
  let pauseTimer = null;
  let activeAudioEl = null;

  function hasNeuralAudio(slideKey) {
    return !!(
      slideKey &&
      window.__STREAMLIT_NARASI_AUDIO__ &&
      window.__STREAMLIT_NARASI_AUDIO__[slideKey]
    );
  }

  function scoreIndonesianVoice(v) {
    const lang = (v.lang || '').toLowerCase();
    const name = (v.name || '').toLowerCase();
    const isId = lang.startsWith('id') || name.includes('indonesia') || name.includes('gadis') || name.includes('damayanti');
    if (!isId) return -1;

    let score = 10;
    // Prioritas tertinggi: suara Neural / Natural (Edge Online & browser modern)
    if (name.includes('natural') || name.includes('neural') || name.includes('wavenet')) score += 100;
    // Prioritas tinggi: Google Bahasa Indonesia (Chrome)
    if (name.includes('google')) score += 85;
    // Suara perempuan hangat cocok untuk bercerita ke anak PAUD/SD
    if (name.includes('gadis') || name.includes('damayanti') || name.includes('female') || name.includes('siri')) score += 35;
    if (name.includes('online')) score += 20;
    if (name.includes('ardi')) score += 15;
    // Hindari suara SAPI5 lokal lama yang kaku jika ada opsi lain
    if (name.includes('andika') && !name.includes('natural') && !name.includes('online')) score -= 10;
    return score;
  }

  function refreshVoices() {
    if (!('speechSynthesis' in window)) return [];
    const all = window.speechSynthesis.getVoices() || [];
    cachedVoices = all
      .map((v) => ({ voice: v, score: scoreIndonesianVoice(v) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.voice);
    return cachedVoices;
  }

  if ('speechSynthesis' in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function getDaftarSuaraIndonesia() {
    if (!cachedVoices.length) refreshVoices();
    return cachedVoices;
  }

  function pilihSuaraTerbaik() {
    const list = getDaftarSuaraIndonesia();
    if (!list.length) return null;
    const savedName = window.LocalDB.get('suaraNarasi', '');
    if (savedName) {
      const match = list.find((v) => v.name === savedName);
      if (match) return match;
    }
    return list[0];
  }

  function setPilihanSuara(voiceName) {
    window.LocalDB.set('suaraNarasi', voiceName || '');
  }

  function bersihkanTeksNarasi(teks) {
    return String(teks || '')
      .replace(/[•·]/g, ', ')
      .replace(/[—–]/g, ', ')
      .replace(/["“”]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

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

  function bacaNarasiAudio(teks, onStateChange = null, slideKey = null) {
    // Prioritas 1: Audio MP3 Neural ceria (GadisNeural ala narator TikTok/CapCut dari server Streamlit)
    if (hasNeuralAudio(slideKey)) {
      try {
        hentikanNarasiAudio();
        const session = ++speakSessionId;
        const audio = new Audio(window.__STREAMLIT_NARASI_AUDIO__[slideKey]);
        activeAudioEl = audio;
        isSpeaking = true;
        if (typeof onStateChange === 'function') onStateChange(true, 'Gadis Neural (Ceria)');

        audio.onended = () => {
          if (session !== speakSessionId) return;
          isSpeaking = false;
          activeAudioEl = null;
          if (typeof onStateChange === 'function') onStateChange(false, 'Gadis Neural (Ceria)');
        };
        audio.onerror = () => {
          if (session !== speakSessionId) return;
          isSpeaking = false;
          activeAudioEl = null;
          if (typeof onStateChange === 'function') onStateChange(false, '');
        };
        audio.play().catch(() => {
          isSpeaking = false;
          activeAudioEl = null;
          if (typeof onStateChange === 'function') onStateChange(false, '');
        });
        return true;
      } catch {
        // lanjut fallback ke Web Speech API
      }
    }

    if (!('speechSynthesis' in window)) return false;
    try {
      hentikanNarasiAudio();
      const session = ++speakSessionId;
      const voice = pilihSuaraTerbaik();
      const isNatural = voice && /natural|neural|google|wavenet/i.test(voice.name);

      // Pecah menjadi potongan kalimat agar ada jeda napas alami saat bercerita
      const rawParts = Array.isArray(teks) ? teks : [teks];
      const sentences = [];
      rawParts.forEach((part) => {
        const clean = bersihkanTeksNarasi(part);
        if (!clean) return;
        const split = clean.match(/[^.!?]+[.!?]?/g) || [clean];
        split.forEach((s) => {
          const trimmed = s.trim();
          if (trimmed) sentences.push(trimmed);
        });
      });

      if (!sentences.length) return false;

      isSpeaking = true;
      if (typeof onStateChange === 'function') onStateChange(true, voice ? voice.name : 'Default Browser');

      const speakNext = (index) => {
        if (session !== speakSessionId) return;
        if (index >= sentences.length) {
          isSpeaking = false;
          if (typeof onStateChange === 'function') onStateChange(false, voice ? voice.name : '');
          return;
        }

        const utter = new SpeechSynthesisUtterance(sentences[index]);
        utter.lang = (voice && voice.lang) || 'id-ID';
        if (voice) utter.voice = voice;
        // Intonasi ramah bercerita (tidak terlalu cepat & tidak monoton)
        utter.rate = isNatural ? 0.96 : 0.92;
        utter.pitch = isNatural ? 1.03 : 1.06;
        utter.volume = 1.0;

        utter.onend = () => {
          if (session !== speakSessionId) return;
          pauseTimer = setTimeout(() => speakNext(index + 1), 220);
        };
        utter.onerror = () => {
          if (session !== speakSessionId) return;
          isSpeaking = false;
          if (typeof onStateChange === 'function') onStateChange(false, '');
        };

        window.speechSynthesis.speak(utter);
      };

      speakNext(0);
      return true;
    } catch {
      isSpeaking = false;
      return false;
    }
  }

  function hentikanNarasiAudio() {
    speakSessionId += 1;
    isSpeaking = false;
    if (pauseTimer) {
      clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    if (activeAudioEl) {
      try {
        activeAudioEl.pause();
        activeAudioEl.currentTime = 0;
      } catch {
        // abaikan
      }
      activeAudioEl = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // abaikan
      }
    }
  }

  function sedangBerbicara() {
    return isSpeaking;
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
    hasNeuralAudio,
    getDaftarSuaraIndonesia,
    pilihSuaraTerbaik,
    setPilihanSuara,
    bacaNarasiAudio,
    hentikanNarasiAudio,
    sedangBerbicara,
    simpanSkorKuis,
    getSkorKuis
  };
})();
