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
   * Membuat file WAV alarm peringatan dini gempa gaya WEA / EAS resmi
   * (Dual-Tone 853 Hz + 960 Hz + sub-punch 440 Hz, volume maksimal & tegas).
   */
  function getAlarmWavUrl() {
    if (alarmWavUrl) return alarmWavUrl;
    const sampleRate = 22050;
    const durationSec = 2.4;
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

    // 3 hentakan tegas ala Wireless Emergency Alert (WEA): Pendek - Pendek - Panjang
    const bursts = [
      [0.0, 0.42],
      [0.56, 0.98],
      [1.14, 2.08]
    ];

    const fadeSec = 0.012;
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let env = 0;
      for (let b = 0; b < bursts.length; b++) {
        const [start, end] = bursts[b];
        if (t >= start && t <= end) {
          const fadeIn = Math.min(1, (t - start) / fadeSec);
          const fadeOut = Math.min(1, (end - t) / fadeSec);
          env = Math.min(fadeIn, fadeOut);
          break;
        }
      }

      let pcm = 0;
      if (env > 0) {
        // Dual-tone resmi EAS/WEA (853 Hz + 960 Hz) ditambah bobot rendah 440 Hz agar mantap di speaker
        const s1 = Math.sin(2 * Math.PI * 853 * t);
        const s2 = Math.sin(2 * Math.PI * 960 * t);
        const sLow = Math.sin(2 * Math.PI * 440 * t);
        const raw = (s1 * 0.52 + s2 * 0.52 + sLow * 0.24) * 1.15;
        // Soft-clipping agar suara maksimal kencang tanpa pecah kasar
        pcm = Math.tanh(raw) * 0.96 * env;
      }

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

      const playBurst = (startOffset, dur) => {
        if (!audioCtx || !isAlarmPlaying) return;
        const now = audioCtx.currentTime + startOffset;
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.75, now + 0.015);
        gain.gain.setValueAtTime(0.75, now + dur - 0.015);
        gain.gain.linearRampToValueAtTime(0.001, now + dur);
        gain.connect(audioCtx.destination);

        [853, 960, 440].forEach((freq, idx) => {
          const osc = audioCtx.createOscillator();
          osc.type = idx === 2 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.connect(gain);
          osc.start(now);
          osc.stop(now + dur + 0.01);
        });
      };

      const playPattern = () => {
        if (!audioCtx || !isAlarmPlaying) return;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        playBurst(0.0, 0.42);
        playBurst(0.56, 0.42);
        playBurst(1.14, 0.92);
      };

      playPattern();
      alarmInterval = setInterval(playPattern, 2400);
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
