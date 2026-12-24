/**
 * AlertController & NotificationService — UC-02 Menerima Notifikasi Peringatan Gempa (SKPL-F002)
 * Metode: pushPeringatanGempa(), cekRadiusLokalPengguna(), bunyikanAlarmDarurat()
 * Menggunakan HTML5 Audio (WAV generator internal) + fallback Web Audio API agar pasti berbunyi
 * di Chrome, Edge, Safari, HP Android/iOS, maupun iframe Streamlit.
 */
window.AlertController = (() => {
  let audioCtx = null;
  let alarmAudioEl = null;
  let alarmWavUrl = null;
  let alarmInterval = null;
  let autoStopTimer = null;
  let isAlarmPlaying = false;
  let aktifAlert = null;

  function cekRadiusLokalPengguna(gempa, pengguna) {
    const jarakKm = window.Models.hitungJarakKm(
      pengguna.latitude,
      pengguna.longitude,
      gempa.episenterLat,
      gempa.episenterLng
    );
    const dalamRadius = jarakKm <= (pengguna.radiusKm || 250);
    const melewatiBatasMag = gempa.magnitudo >= (pengguna.batasMagnitudo || 4.5);
    return {
      jarakKm,
      dalamRadius,
      melewatiBatasMag,
      terdampak: dalamRadius && melewatiBatasMag
    };
  }

  /**
   * Membuat file WAV Sirine Peringatan Bencana (Civil Defense / Disaster Siren)
   * 44.1 kHz, sapuan gagah 360 Hz -> 720 Hz -> 360 Hz (siklus 3.2 detik),
   * harmonik terompet dual-rotor + gema ruang terbuka, volume maksimal.
   */
  function getAlarmWavUrl() {
    if (alarmWavUrl) return alarmWavUrl;
    const sampleRate = 44100;
    const durationSec = 3.2;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const dry = new Float32Array(numSamples);
    let phaseA = 0;
    let phaseB = 0;

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      // Kurva sirine bencana klasik: naik mantap (0-1.35s), tahan puncak (1.35-1.75s), turun dramatis (1.75-3.2s)
      let ratio = 0;
      if (t < 1.35) {
        const u = t / 1.35;
        ratio = 0.5 - 0.5 * Math.cos(Math.PI * u);
      } else if (t < 1.75) {
        ratio = 1.0;
      } else {
        const u = (t - 1.75) / (durationSec - 1.75);
        ratio = 0.5 + 0.5 * Math.cos(Math.PI * u);
      }

      const freq = 360 + 360 * ratio; // 360 Hz s.d. 720 Hz (berat, tegas, tidak melengking)
      phaseA += (2 * Math.PI * freq) / sampleRate;
      phaseB += (2 * Math.PI * (freq * 1.007)) / sampleRate; // Dual-rotor detune ala sirine mekanik asli

      // Harmonik terompet sirine (fundamental + oktaf + 3rd + 4th harmonic)
      const hornA =
        Math.sin(phaseA) * 0.55 +
        Math.sin(phaseA * 2) * 0.28 +
        Math.sin(phaseA * 3) * 0.16 +
        Math.sin(phaseA * 4) * 0.08;
      const hornB =
        Math.sin(phaseB) * 0.45 +
        Math.sin(phaseB * 2) * 0.22 +
        Math.sin(phaseB * 3) * 0.12;

      dry[i] = (hornA + hornB) * 0.68;
    }

    // Tambah efek gema ruang terbuka (outdoor echo) melingkar agar loop 100% mulus tanpa bunyi putus
    const d1 = Math.floor(sampleRate * 0.14);
    const d2 = Math.floor(sampleRate * 0.29);
    for (let i = 0; i < numSamples; i++) {
      const idx1 = (i - d1 + numSamples) % numSamples;
      const idx2 = (i - d2 + numSamples) % numSamples;
      const mixed = dry[i] + dry[idx1] * 0.30 + dry[idx2] * 0.16;
      // Maksimalkan kekerasan suara dengan soft-saturation hangat
      const pcm = Math.tanh(mixed * 1.45) * 0.98;
      view.setInt16(44 + i * 2, Math.floor(pcm * 32767), true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    alarmWavUrl = URL.createObjectURL(blob);
    return alarmWavUrl;
  }

  function bunyikanWebAudioFallback() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }

      const playSweep = () => {
        if (!audioCtx || !isAlarmPlaying) return;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const now = audioCtx.currentTime;

        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.01, now);
        gain.gain.linearRampToValueAtTime(0.75, now + 0.12);
        gain.gain.setValueAtTime(0.75, now + 3.05);
        gain.gain.linearRampToValueAtTime(0.01, now + 3.2);

        filter.connect(gain);
        gain.connect(audioCtx.destination);

        [1.0, 1.007].forEach((mult) => {
          const osc = audioCtx.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(360 * mult, now);
          osc.frequency.linearRampToValueAtTime(720 * mult, now + 1.35);
          osc.frequency.setValueAtTime(720 * mult, now + 1.75);
          osc.frequency.linearRampToValueAtTime(360 * mult, now + 3.2);
          osc.connect(filter);
          osc.start(now);
          osc.stop(now + 3.22);
        });
      };

      playSweep();
      alarmInterval = setInterval(playSweep, 3200);
    } catch {
      // abaikan bila perangkat bisu / blokir audio
    }
  }

  function bunyikanAlarmDarurat() {
    hentikanAlarm();
    isAlarmPlaying = true;

    // Getar perangkat pada smartphone Android
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([300, 150, 300, 150, 600]);
      } catch {
        // abaikan
      }
    }

    try {
      const url = getAlarmWavUrl();
      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = 1.0;
      alarmAudioEl = audio;

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Jika <audio> diblokir, coba fallback Web Audio API
          bunyikanWebAudioFallback();
        });
      }
    } catch {
      bunyikanWebAudioFallback();
    }

    // Hentikan otomatis setelah 12 detik agar nyaman saat presentasi
    autoStopTimer = setTimeout(() => hentikanAlarm(), 12000);
  }

  function hentikanAlarm() {
    isAlarmPlaying = false;
    if (autoStopTimer) {
      clearTimeout(autoStopTimer);
      autoStopTimer = null;
    }
    if (alarmInterval) {
      clearInterval(alarmInterval);
      alarmInterval = null;
    }
    if (alarmAudioEl) {
      try {
        alarmAudioEl.pause();
        alarmAudioEl.currentTime = 0;
      } catch {
        // abaikan
      }
      alarmAudioEl = null;
    }
    if (audioCtx) {
      try {
        audioCtx.close();
      } catch {
        // abaikan
      }
      audioCtx = null;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(0);
      } catch {
        // abaikan
      }
    }
  }

  function sedangBerbunyi() {
    return isAlarmPlaying;
  }

  function kirimWebPushBrowser(judul, body) {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(judul, {
          body,
          icon: './assets/icon.svg',
          tag: 'siagagempa-alert',
          requireInteraction: true
        });
      } catch {
        // abaikan jika dijalankan dari file://
      }
    }
  }

  function pushPeringatanGempa(gempa, pengguna, paksaTampil = false) {
    const evaluasi = cekRadiusLokalPengguna(gempa, pengguna);
    if (!evaluasi.terdampak && !paksaTampil) {
      return { terkirim: false, evaluasi };
    }

    const modeHint =
      pengguna.modePengguna === 'Guru/Sekolah'
        ? 'MODE GURU: Segera pimpin siswa Merunduk-Berlindung-Berpegangan & siapkan evakuasi ke titik kumpul sekolah!'
        : pengguna.modePengguna === 'Orang Tua'
        ? 'MODE ORANG TUA: Lindungi keluarga sekarang, lalu cek kabar anak & sekolah via fitur "Saya Aman".'
        : 'Segera lindungi kepala (Drop-Cover-Hold On) dan menjauh dari kaca serta bangunan retak!';

    const notif = new window.Models.NotifikasiPeringatan({
      idGempa: gempa.idGempa,
      judulPeringatan: `PERINGATAN DINI GEMPA M ${gempa.magnitudo.toFixed(1)}`,
      pesan: `${gempa.wilayah} (${evaluasi.jarakKm} km dari lokasi Anda) • Kedalaman ${gempa.kedalamanKm} km. ${modeHint}`,
      radiusDampakKm: evaluasi.jarakKm,
      magnitudo: gempa.magnitudo
    });

    const log = window.LocalDB.get('logNotifikasi', []);
    log.unshift(notif);
    window.LocalDB.set('logNotifikasi', log.slice(0, 30));

    aktifAlert = { gempa, notif, evaluasi, modeHint };
    kirimWebPushBrowser(notif.judulPeringatan, notif.pesan);
    bunyikanAlarmDarurat();

    return { terkirim: true, notif, evaluasi, modeHint, gempa };
  }

  function getRiwayatNotifikasi() {
    return window.LocalDB.get('logNotifikasi', []);
  }

  function getJumlahBelumDibaca() {
    return getRiwayatNotifikasi().filter((n) => !n.statusBaca).length;
  }

  function tandaiSemuaDibaca() {
    const log = getRiwayatNotifikasi().map((n) => ({ ...n, statusBaca: true }));
    window.LocalDB.set('logNotifikasi', log);
    return log;
  }

  function getAktifAlert() {
    return aktifAlert;
  }

  function tutupAlert() {
    hentikanAlarm();
    aktifAlert = null;
  }

  return {
    cekRadiusLokalPengguna,
    pushPeringatanGempa,
    bunyikanAlarmDarurat,
    hentikanAlarm,
    sedangBerbunyi,
    getRiwayatNotifikasi,
    getJumlahBelumDibaca,
    tandaiSemuaDibaca,
    getAktifAlert,
    tutupAlert
  };
})();
