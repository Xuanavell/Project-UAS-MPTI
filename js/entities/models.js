/**
 * Kelas Entitas & Boundary Eksternal sesuai Class Diagram (Bab 3.3 SKPL-SC-08)
 * - Pengguna, NotifikasiPeringatan, InformasiGempa, KonfirmasiKeselamatan,
 *   TitikKumpulAman, PanduanMitigasi, MateriEdukasiAnak, BMKG_IntegrationService
 */
window.Models = (() => {
  // Rumus Haversine (km) untuk perhitungan radius gempa & jarak titik kumpul
  function hitungJarakKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 10) / 10;
  }

  function parseBMKGCoord(raw) {
    if (raw.Coordinates && raw.Coordinates.includes(',')) {
      const [lat, lng] = raw.Coordinates.split(',').map((v) => parseFloat(v.trim()));
      if (!Number.isNaN(lat) && !Number.isNaN(lng)) return { lat, lng };
    }
    const latNum = parseFloat(String(raw.Lintang || '0').replace(',', '.')) || 0;
    const lngNum = parseFloat(String(raw.Bujur || '0').replace(',', '.')) || 0;
    const lat = String(raw.Lintang || '').toUpperCase().includes('LS') ? -Math.abs(latNum) : Math.abs(latNum);
    const lng = String(raw.Bujur || '').toUpperCase().includes('BB') ? -Math.abs(lngNum) : Math.abs(lngNum);
    return { lat, lng };
  }

  class InformasiGempa {
    constructor(raw, sumber = 'API Terbuka BMKG') {
      const { lat, lng } = parseBMKGCoord(raw);
      this.idGempa = raw.idGempa || `BMKG-${(raw.DateTime || raw.Tanggal + raw.Jam).replace(/[^0-9A-Za-z]/g, '').slice(0, 16)}`;
      this.tanggal = raw.Tanggal || '-';
      this.jam = raw.Jam || '-';
      this.waktuKejadian = raw.DateTime || `${this.tanggal} ${this.jam}`;
      this.magnitudo = parseFloat(raw.Magnitude || raw.magnitudo || 0);
      this.kedalamanKm = parseFloat(String(raw.Kedalaman || raw.kedalamanKm || '10').replace(/[^0-9.]/g, '')) || 10;
      this.episenterLat = raw.episenterLat ?? lat;
      this.episenterLng = raw.episenterLng ?? lng;
      this.lintang = raw.Lintang || `${Math.abs(this.episenterLat).toFixed(2)} ${this.episenterLat < 0 ? 'LS' : 'LU'}`;
      this.bujur = raw.Bujur || `${Math.abs(this.episenterLng).toFixed(2)} ${this.episenterLng >= 0 ? 'BT' : 'BB'}`;
      this.wilayah = raw.Wilayah || raw.wilayah || 'Wilayah Indonesia';
      this.potensiTsunami = raw.Potensi || raw.potensiTsunami || 'Tidak berpotensi tsunami';
      this.dirasakan = raw.Dirasakan || raw.dirasakan || 'Belum ada laporan intensitas MMI';
      this.shakemap = raw.Shakemap ? `https://data.bmkg.go.id/DataMKG/TEWS/${raw.Shakemap}` : '';
      this.sumber = sumber;
    }

    getDetailGempa() {
      return {
        idGempa: this.idGempa,
        magnitudo: this.magnitudo,
        kedalamanKm: this.kedalamanKm,
        koordinat: `${this.lintang}, ${this.bujur}`,
        wilayah: this.wilayah,
        waktu: `${this.tanggal} • ${this.jam}`,
        dirasakan: this.dirasakan,
        potensiTsunami: this.potensiTsunami
      };
    }

    static simpanCacheLokal(daftarGempa) {
      window.LocalDB.set('cacheGempa', {
        lastSync: new Date().toISOString(),
        data: daftarGempa
      });
    }
  }

  class TitikKumpulAman {
    constructor(data) {
      Object.assign(this, data);
    }

    hitungJarakRute(userLat, userLng) {
      const jarakKm = hitungJarakKm(userLat, userLng, this.latitude, this.longitude);
      // Estimasi jalan kaki 4.5 km/jam (rute evakuasi darurat) dan kendaraan 25 km/jam
      const estimasiJalanMenit = Math.max(1, Math.round((jarakKm / 4.5) * 60));
      const estimasiKendaraanMenit = Math.max(1, Math.round((jarakKm / 25) * 60));
      return { jarakKm, estimasiJalanMenit, estimasiKendaraanMenit };
    }
  }

  class KonfirmasiKeselamatan {
    constructor({ idPengguna, namaPengguna, modePengguna, lokasiLat, lokasiLng, lokasiLabel, catatan, penerima, terkirim }) {
      this.idKonfirmasi = 'AMAN-' + Date.now().toString(36).toUpperCase();
      this.idPengguna = idPengguna;
      this.namaPengguna = namaPengguna;
      this.modePengguna = modePengguna;
      this.status = 'Saya Aman';
      this.waktuLapor = new Date().toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
      }) + ' WIB';
      this.lokasiLat = lokasiLat;
      this.lokasiLng = lokasiLng;
      this.lokasiLabel = lokasiLabel || '';
      this.catatan = catatan || 'Saya dalam kondisi aman setelah gempa.';
      this.penerima = penerima || [];
      this.terkirim = terkirim;
    }

    simpanOutboxOffline() {
      this.terkirim = false;
      const list = window.LocalDB.get('konfirmasiKeselamatan', []);
      list.unshift(this);
      window.LocalDB.set('konfirmasiKeselamatan', list);
      return this;
    }
  }

  class NotifikasiPeringatan {
    constructor({ idGempa, judulPeringatan, pesan, radiusDampakKm, magnitudo }) {
      this.idNotifikasi = 'NTF-' + Date.now().toString(36).toUpperCase();
      this.idGempa = idGempa;
      this.judulPeringatan = judulPeringatan;
      this.pesan = pesan;
      this.waktuKirim = new Date().toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
      }) + ' WIB';
      this.radiusDampakKm = radiusDampakKm;
      this.magnitudo = magnitudo;
      this.statusBaca = false;
    }
  }

  /**
   * Boundary Eksternal: BMKG_IntegrationService (Tabel 6 No. 8 SKPL-SC-08)
   */
  const BMKG_IntegrationService = {
    endpointAPI: 'https://data.bmkg.go.id/DataMKG/TEWS/',
    lastSync: null,
    statusIntegrasi: 'Siap',

    async fetchEndpoint(type) {
      // Prioritas 0: Data live BMKG yang ditarik langsung oleh server Python Streamlit
      if (window.__STREAMLIT_BMKG_LIVE__ && window.__STREAMLIT_BMKG_LIVE__[type]) {
        return {
          json: window.__STREAMLIT_BMKG_LIVE__[type],
          sumber: 'API Resmi BMKG (Live via Streamlit)'
        };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        // Prioritas 1: Proxy PHP lokal (bebas CORS ketika dijalankan via server PHP)
        if (!window.__STREAMLIT_MODE__ && window.location.protocol.startsWith('http')) {
          const proxyRes = await fetch(`./api/bmkg.php?type=${type}`, { signal: controller.signal });
          if (proxyRes.ok) {
            const json = await proxyRes.json();
            if (json && json.Infogempa) {
              clearTimeout(timer);
              return { json, sumber: 'API Resmi BMKG (Live via Proxy)' };
            }
          }
        }
        // Prioritas 2: Langsung ke Open Data BMKG
        const directRes = await fetch(`${this.endpointAPI}${type}.json`, { signal: controller.signal });
        if (directRes.ok) {
          const json = await directRes.json();
          if (json && json.Infogempa) {
            clearTimeout(timer);
            return { json, sumber: 'API Resmi BMKG (Live)' };
          }
        }
      } catch {
        // Fallback ditangani di bawah
      } finally {
        clearTimeout(timer);
      }
      return null;
    },

    async tarikDataGempaTerkini(isSimulatedOffline = false) {
      const startTime = performance.now();
      if (!isSimulatedOffline && navigator.onLine) {
        const [autoRes, terkiniRes, dirasakanRes] = await Promise.all([
          this.fetchEndpoint('autogempa'),
          this.fetchEndpoint('gempaterkini'),
          this.fetchEndpoint('gempadirasakan')
        ]);

        if (autoRes && autoRes.json.Infogempa && autoRes.json.Infogempa.gempa) {
          const utama = new InformasiGempa(autoRes.json.Infogempa.gempa, autoRes.sumber);
          const listRaw = [];
          if (dirasakanRes?.json?.Infogempa?.gempa) {
            const arr = Array.isArray(dirasakanRes.json.Infogempa.gempa) ? dirasakanRes.json.Infogempa.gempa : [dirasakanRes.json.Infogempa.gempa];
            listRaw.push(...arr);
          }
          if (terkiniRes?.json?.Infogempa?.gempa) {
            const arr = Array.isArray(terkiniRes.json.Infogempa.gempa) ? terkiniRes.json.Infogempa.gempa : [terkiniRes.json.Infogempa.gempa];
            listRaw.push(...arr);
          }

          const seen = new Set([utama.idGempa]);
          const riwayat = [utama];
          for (const item of listRaw) {
            const g = new InformasiGempa(item, autoRes.sumber);
            if (!seen.has(g.idGempa)) {
              seen.add(g.idGempa);
              riwayat.push(g);
            }
            if (riwayat.length >= 16) break;
          }

          this.lastSync = new Date().toLocaleTimeString('id-ID') + ' WIB';
          this.statusIntegrasi = 'Terhubung Live ke BMKG';
          InformasiGempa.simpanCacheLokal(riwayat);
          return {
            utama,
            riwayat,
            sumber: autoRes.sumber,
            latensiMs: Math.round(performance.now() - startTime)
          };
        }
      }

      // Fallback: cache lokal IndexedDB/localStorage atau dataset cadangan format BMKG
      const cached = window.LocalDB.get('cacheGempa');
      if (cached && Array.isArray(cached.data) && cached.data.length > 0) {
        this.statusIntegrasi = isSimulatedOffline || !navigator.onLine ? 'Mode Luring (Cache Lokal)' : 'Cache Lokal BMKG';
        const riwayat = cached.data.map((d) => new InformasiGempa(d, 'Cache Lokal BMKG'));
        return {
          utama: riwayat[0],
          riwayat,
          sumber: this.statusIntegrasi,
          latensiMs: Math.round(performance.now() - startTime)
        };
      }

      const fallbackUtama = new InformasiGempa(window.BMKG_FALLBACK_DATA.autogempa, 'Dataset Referensi BMKG (Offline Cache)');
      const fallbackRiwayat = window.BMKG_FALLBACK_DATA.riwayat.map(
        (d) => new InformasiGempa(d, 'Dataset Referensi BMKG (Offline Cache)')
      );
      InformasiGempa.simpanCacheLokal(fallbackRiwayat);
      this.lastSync = new Date().toLocaleTimeString('id-ID') + ' WIB';
      this.statusIntegrasi = isSimulatedOffline || !navigator.onLine ? 'Mode Luring (Cache Lokal)' : 'Cache Lokal BMKG (Fallback)';
      return {
        utama: fallbackUtama,
        riwayat: fallbackRiwayat,
        sumber: this.statusIntegrasi,
        latensiMs: Math.round(performance.now() - startTime)
      };
    },

    terimaWebhookPeringatan(skenario) {
      const now = new Date();
      const jam = now.toLocaleTimeString('id-ID', { hour12: false }) + ' WIB';
      const tanggal = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      const raw = {
        Tanggal: tanggal,
        Jam: jam,
        DateTime: now.toISOString(),
        Coordinates: `${skenario.lat},${skenario.lng}`,
        Lintang: `${Math.abs(skenario.lat).toFixed(2)} ${skenario.lat < 0 ? 'LS' : 'LU'}`,
        Bujur: `${Math.abs(skenario.lng).toFixed(2)} BT`,
        Magnitude: String(skenario.magnitudo),
        Kedalaman: `${skenario.kedalamanKm} km`,
        Wilayah: skenario.wilayah,
        Potensi: 'Tidak berpotensi tsunami',
        Dirasakan: skenario.dirasakan
      };
      return new InformasiGempa(raw, 'Simulasi Peringatan Dini BMKG (Webhook)');
    }
  };

  return {
    hitungJarakKm,
    InformasiGempa,
    TitikKumpulAman,
    KonfirmasiKeselamatan,
    NotifikasiPeringatan,
    BMKG_IntegrationService
  };
})();
