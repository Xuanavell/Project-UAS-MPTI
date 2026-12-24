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
   * Membuat file WAV sirine peringatan dini gempa (durasi 1.6 detik, 16-bit PCM mono)
   * secara langsung di memori browser (100% offline & bebas CORS).
   */
  function getAlarmWavUrl() {
    if (alarmWavUrl) return alarmWavUrl;
    const sampleRate = 22050;
    const durationSec = 1.6;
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
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    let phase = 0;
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let amp = 0;
      let freq = 880;

      // Pola peringatan gempa: 2 bip tegas (880Hz -> 1180Hz) + nada naik darurat
      if (t < 0.22) {
        freq = 920;
        amp = 0.65;
      } else if (t >= 0.30 && t < 0.52) {
        freq = 1220;
        amp = 0.65;
      } else if (t >= 0.62 && t < 1.38) {
        const p = (t - 0.62) / 0.76;
        freq = 780 + 520 * Math.sin(p * Math.PI);
        amp = 0.72;
      }

      // Envelope halus agar tidak bunyi "klik"
      const sampleVal = amp > 0 ? Math.sin(phase) * 0.75 + Math.sin(phase * 2) * 0.25 : 0;
      phase += (2 * Math.PI * freq) / sampleRate;
      const pcm = Math.max(-1, Math.min(1, sampleVal * amp));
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

      const playTone = () => {
        if (!audioCtx || !isAlarmPlaying) return;
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.linearRampToValueAtTime(1260, now + 0.35);
        osc.frequency.linearRampToValueAtTime(820, now + 0.7);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.45, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.78);
      };

      playTone();
      alarmInterval = setInterval(playTone, 1000);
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
      audio.volume = 0.9;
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
