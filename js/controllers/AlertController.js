/**
 * AlertController & NotificationService — UC-02 Menerima Notifikasi Peringatan Gempa (SKPL-F002)
 * Metode: pushPeringatanGempa(), cekRadiusLokalPengguna(), bunyikanAlarmDarurat()
 */
window.AlertController = (() => {
  let audioCtx = null;
  let alarmInterval = null;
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

  function bunyikanAlarmDarurat() {
    hentikanAlarm();
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioCtx = new AudioContextClass();

      const playTone = () => {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(780, now);
        osc.frequency.linearRampToValueAtTime(1180, now + 0.35);
        osc.frequency.linearRampToValueAtTime(780, now + 0.7);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.14, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.78);
      };

      playTone();
      alarmInterval = setInterval(playTone, 1100);
      // Hentikan otomatis setelah 10 detik agar tidak mengganggu saat presentasi
      setTimeout(() => hentikanAlarm(), 10000);
    } catch {
      // Browser memblokir autoplay audio jika belum ada interaksi user
    }
  }

  function hentikanAlarm() {
    if (alarmInterval) {
      clearInterval(alarmInterval);
      alarmInterval = null;
    }
    if (audioCtx) {
      try {
        audioCtx.close();
      } catch {
        // abaikan
      }
      audioCtx = null;
    }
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
    getRiwayatNotifikasi,
    getJumlahBelumDibaca,
    tandaiSemuaDibaca,
    getAktifAlert,
    tutupAlert
  };
})();
