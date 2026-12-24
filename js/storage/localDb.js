/**
 * LocalDB — Penyimpanan Persisten Lokal (localStorage + mirror IndexedDB)
 * Sesuai Deployment Diagram SKPL-SC-08 (Service Worker & Local Cache / IndexedDB)
 * dan CDM Entitas: Pengguna, InformasiGempa, NotifikasiPeringatan, KonfirmasiKeselamatan, TitikKumpulAman.
 */
window.LocalDB = (() => {
  const PREFIX = 'siagagempa_sc08_';
  const IDB_NAME = 'SiagaGempaJatengDB';
  const IDB_STORE = 'kv_store';
  const memoryStore = {};
  let idbPromise = null;

  function openIDB() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return idbPromise;
  }

  function mirrorToIDB(key, value) {
    openIDB().then((db) => {
      if (!db) return;
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
      } catch {
        // abaikan jika quota penuh
      }
    });
  }

  function get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        memoryStore[key] = parsed;
        return parsed;
      }
    } catch {
      // Fallback ke memoryStore bila browser membatasi localStorage di dalam iframe
    }
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : fallback;
  }

  function set(key, value) {
    memoryStore[key] = value;
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // abaikan jika storage dibatasi / penuh
    }
    mirrorToIDB(key, value);
    return value;
  }

  function initDefaults() {
    const existingUser = get('pengguna');
    if (!existingUser) {
      set('pengguna', {
        idPengguna: 'USR-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
        nama: 'Pengguna Siaga Jateng',
        email: 'pengguna@siagagempa.id',
        modePengguna: 'Masyarakat Umum', // 'Masyarakat Umum' | 'Guru/Sekolah' | 'Orang Tua'
        instansi: 'Kota Semarang, Jawa Tengah',
        latitude: -6.9932, // Default netral: Pusat Kota Semarang
        longitude: 110.4203,
        lokasiLabel: 'Kota Semarang, Jawa Tengah',
        lokasiManual: false,
        fcmToken: 'fcm-webpush-' + Math.random().toString(36).slice(2, 12),
        batasMagnitudo: 4.5,
        radiusKm: 250,
        izinLokasi: true,
        izinNotifikasi: true,
        sudahOnboarding: false
      });
    } else if (
      typeof existingUser.lokasiLabel === 'string' &&
      (existingUser.lokasiLabel.toLowerCase().includes('udinus') || existingUser.lokasiLabel.includes('GPS/Default'))
    ) {
      existingUser.latitude = -6.9932;
      existingUser.longitude = 110.4203;
      existingUser.lokasiLabel = 'Kota Semarang, Jawa Tengah';
      existingUser.lokasiManual = false;
      set('pengguna', existingUser);
    }

    if (!get('kontakDarurat')) {
      set('kontakDarurat', [
        { id: 'KT-01', nama: 'Ibu Siti (Keluarga)', hubungan: 'Orang Tua / Keluarga', telepon: '0812-2800-1122', grup: 'Keluarga' },
        { id: 'KT-02', nama: 'Bpk. Budi Santoso (Wali Kelas 4A)', hubungan: 'Guru / Sekolah', telepon: '0813-2500-3344', grup: 'Sekolah' },
        { id: 'KT-03', nama: 'Grup Wali Murid SDN Pleburan 01', hubungan: 'Grup Sekolah', telepon: '0856-4000-5566', grup: 'Sekolah' }
      ]);
    }

    const existingTk = get('titikKumpul');
    if (!existingTk) {
      set('titikKumpul', window.TITIK_KUMPUL_DEFAULT || []);
    } else if (Array.isArray(existingTk)) {
      let changed = false;
      const cleaned = existingTk.map((t) => {
        if (t && t.idTitik === 'TK-SMG-02' && String(t.namaLokasi || '').includes('UDINUS')) {
          changed = true;
          return { ...t, namaLokasi: 'Lapangan Imam Bonjol Semarang Tengah' };
        }
        return t;
      });
      if (changed) set('titikKumpul', cleaned);
    }

    if (!get('logNotifikasi')) {
      set('logNotifikasi', [
        {
          idNotifikasi: 'NTF-INIT-01',
          idGempa: 'BMKG-20261217-01',
          judulPeringatan: 'Pembaruan Gempa Terkini BMKG (M 5.1)',
          pesan: '28 km Tenggara CILACAP-JATENG • Kedalaman 18 km • Tidak berpotensi tsunami. Dirasakan II-III MMI di Semarang.',
          waktuKirim: '17 Des 2026, 16:42 WIB',
          radiusDampakKm: 162,
          magnitudo: 5.1,
          statusBaca: true
        }
      ]);
    }

    if (!get('konfirmasiKeselamatan')) {
      set('konfirmasiKeselamatan', []);
    }

    if (!get('mitigasiChecklist')) {
      set('mitigasiChecklist', {});
    }

    if (!get('edukasiOffline')) {
      set('edukasiOffline', ['EDU-01', 'EDU-03']);
    }

    if (!get('kuisSkor')) {
      set('kuisSkor', null);
    }
  }

  return {
    get,
    set,
    initDefaults
  };
})();
