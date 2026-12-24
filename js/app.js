/**
 * SiagaGempa Jateng — Aplikasi Web PWA (SKPL-SC-08)
 * Antarmuka bersih, sederhana, dan menggunakan ikon vektor standar tanpa emoji.
 */
(() => {
  window.LocalDB.initDefaults();
  const ico = (name, size = 16, cls = '') => window.Icons.render(name, size, cls);

  const appState = {
    currentView: 'beranda',
    systemState: 'Init_Config',
    simulatedOffline: false,
    selectedGempaId: null,
    selectedTitikId: null,
    petaFilter: { kabKota: 'Semua', kategori: 'Semua', kataKunci: '' },
    mitigasiFilter: { fase: 'Semua', lokasi: 'Semua' },
    edukasiFilter: { usia: 'Semua', media: 'Semua' },
    leafletGempaMap: null,
    leafletEvakMap: null,
    syncTimer: null
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(pesan, type = 'info') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = pesan;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  function magClass(mag) {
    if (mag >= 5.5) return 'high';
    if (mag >= 4.5) return 'med';
    return 'low';
  }

  function modeIconName(mode) {
    if (mode === 'Guru/Sekolah') return 'graduationCap';
    if (mode === 'Orang Tua') return 'users';
    return 'user';
  }

  function isOfflineNow() {
    return appState.simulatedOffline || !navigator.onLine;
  }

  function setSystemState(newState) {
    appState.systemState = newState;
    const banner = document.getElementById('offlineBanner');
    if (banner) {
      banner.classList.toggle('hidden', !isOfflineNow());
    }
  }

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    window.LocalDB.set('tema', t);
    const btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.innerHTML = t === 'dark' ? ico('sun', 17) : ico('moon', 17);
      btn.title = t === 'dark' ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap';
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(next === 'dark' ? 'Mode Gelap diaktifkan.' : 'Mode Terang diaktifkan.', 'info');
    if (appState.currentView === 'mode') renderCurrentView();
  }

  function applyUserModeHeader() {
    const user = window.ProfilController.getPengguna();
    document.getElementById('topbarModeIcon').innerHTML = ico(modeIconName(user.modePengguna), 15);
    document.getElementById('topbarModeLabel').textContent = user.modePengguna;
    updateBadges();
  }

  function updateBadges() {
    const unread = window.AlertController.getJumlahBelumDibaca();
    const badge = document.getElementById('notifBadgeCount');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'inline-flex' : 'none';
    }
  }

  function navigateTo(view) {
    appState.currentView = view;
    window.EdukasiController.hentikanNarasiAudio();

    document.querySelectorAll('#desktopNav button, #mobileNav button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function destroyLeafletMaps() {
    if (appState.leafletGempaMap) {
      appState.leafletGempaMap.remove();
      appState.leafletGempaMap = null;
    }
    if (appState.leafletEvakMap) {
      appState.leafletEvakMap.remove();
      appState.leafletEvakMap = null;
    }
  }

  function renderCurrentView() {
    destroyLeafletMaps();
    const root = document.getElementById('appView');
    switch (appState.currentView) {
      case 'beranda':
        renderBeranda(root);
        break;
      case 'gempa':
        renderInfoGempa(root);
        break;
      case 'peta':
        renderPetaEvakuasi(root);
        break;
      case 'mitigasi':
        renderMitigasi(root);
        break;
      case 'edukasi':
        renderEdukasi(root);
        break;
      case 'aman':
        renderSayaAman(root);
        break;
      case 'mode':
        renderModePengaturan(root);
        break;
      default:
        renderBeranda(root);
    }
  }

  // =========================================================================
  // BERANDA
  // =========================================================================
  function renderBeranda(root) {
    const user = window.ProfilController.getPengguna();
    const { utama, sumber } = window.GempaController.getCachedState();
    const semuaTitik = window.EvakuasiController.getTitikKumpulTerdekat(user.latitude, user.longitude);
    const terdekat = semuaTitik[0];
    const laporanTerakhir = window.SafetyController.getRiwayatLaporan()[0];
    const jarakGempa = utama
      ? window.Models.hitungJarakKm(user.latitude, user.longitude, utama.episenterLat, utama.episenterLng)
      : '-';

    let greeting = 'Pemantauan Gempa Bumi Jawa Tengah';
    let subtitle = 'Informasi gempa resmi BMKG, titik kumpul aman terdekat, serta panduan kesiapsiagaan bencana.';
    let shortcutBar = '';

    if (user.modePengguna === 'Guru/Sekolah') {
      greeting = 'Beranda Guru & Sekolah';
      subtitle = 'Akses cepat prosedur evakuasi siswa, materi edukasi ramah anak, dan pelaporan keselamatan ke orang tua.';
      shortcutBar = `
        <div class="shortcut-row">
          <div style="display:flex;align-items:center;gap:9px;">
            <span class="icon-circle">${ico('graduationCap', 18)}</span>
            <div>
              <div style="font-weight:600;font-size:0.9rem;">Akses Cepat Guru / Sekolah</div>
              <div class="small">Persiapan kelas dan komunikasi evakuasi murid</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" data-goto="edukasi">${ico('bookOpen', 15)} Bahan Ajar Anak</button>
            <button class="btn btn-sm btn-outline" id="gotoMitigasiSekolah">${ico('shield', 15)} Prosedur Kelas</button>
            <button class="btn btn-sm btn-safe" data-goto="aman">${ico('checkCircle', 15)} Kabari Orang Tua</button>
          </div>
        </div>`;
    } else if (user.modePengguna === 'Orang Tua') {
      greeting = 'Beranda Orang Tua';
      subtitle = 'Pantau peringatan dini gempa secara serentak bersama sekolah dan kabari kondisi keselamatan keluarga.';
      shortcutBar = `
        <div class="shortcut-row">
          <div style="display:flex;align-items:center;gap:9px;">
            <span class="icon-circle green">${ico('users', 18)}</span>
            <div>
              <div style="font-weight:600;font-size:0.9rem;">Akses Cepat Keluarga</div>
              <div class="small">${window.ProfilController.getKontakDarurat().length} kontak darurat keluarga & sekolah tersimpan</div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-safe" data-goto="aman">${ico('checkCircle', 15)} Kirim "Saya Aman"</button>
            <button class="btn btn-sm btn-primary" data-goto="edukasi">${ico('bookOpen', 15)} Edukasi Anak</button>
            <button class="btn btn-sm btn-outline" data-goto="peta">${ico('mapPin', 15)} Titik Kumpul</button>
          </div>
        </div>`;
    }

    root.innerHTML = `
      <section class="summary-strip">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <span class="tag tag-blue">${ico(modeIconName(user.modePengguna), 13)} ${esc(user.modePengguna)}</span>
            <span class="small">${ico('mapPin', 13)} ${esc(user.lokasiLabel)}</span>
          </div>
          <h2>${esc(greeting)}</h2>
          <p class="muted">${esc(subtitle)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-safe" data-goto="aman">${ico('checkCircle', 16)} Saya Aman</button>
          <button class="btn btn-outline" data-goto="peta">${ico('map', 16)} Peta Evakuasi</button>
        </div>
      </section>

      ${shortcutBar}

      <div class="grid-4" style="margin-bottom:18px;">
        <div class="stat-card">
          <div class="stat-label">Gempa Terkini BMKG</div>
          <div class="stat-value">${utama ? `M ${utama.magnitudo.toFixed(1)}` : '-'}</div>
          <div class="small">${utama ? `${jarakGempa} km dari posisi Anda` : 'Memuat data'}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Titik Kumpul Jawa Tengah</div>
          <div class="stat-value">${semuaTitik.length} Lokasi</div>
          <div class="small">Terverifikasi di wilayah pilot</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Filter Peringatan Anda</div>
          <div class="stat-value">M ≥ ${Number(user.batasMagnitudo).toFixed(1)}</div>
          <div class="small">Radius pantau ${user.radiusKm} km</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Koneksi Data BMKG</div>
          <div class="stat-value" style="font-size:1.05rem;padding-top:4px;">${isOfflineNow() ? 'Luring (Cache)' : 'Terhubung'}</div>
          <div class="small">${esc(sumber)}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        <!-- Ringkasan Gempa Terkini -->
        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('activity', 17)} Informasi Gempa Terkini</div>
            <button class="link-btn" data-goto="gempa">Lihat semua ${ico('chevronRight', 15)}</button>
          </div>
          ${
            utama
              ? `
            <div style="display:flex;gap:14px;align-items:center;">
              <div class="mag-box ${magClass(utama.magnitudo)}">
                <span>MAG</span>
                <strong>${utama.magnitudo.toFixed(1)}</strong>
              </div>
              <div>
                <div style="font-weight:700;">${esc(utama.wilayah)}</div>
                <div class="small">${esc(utama.tanggal)} • ${esc(utama.jam)}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
                  <span class="tag tag-gray">Kedalaman ${utama.kedalamanKm} km</span>
                  <span class="tag tag-green">${esc(utama.potensiTsunami)}</span>
                </div>
              </div>
            </div>
            <div class="info-cell" style="margin-top:12px;">
              <div class="k">Dirasakan (Skala MMI)</div>
              <div class="v" style="font-weight:500;">${esc(utama.dirasakan)}</div>
            </div>
          `
              : `<p class="muted">Memuat data gempa...</p>`
          }
        </div>

        <!-- Titik Kumpul Terdekat -->
        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('mapPin', 17)} Titik Kumpul Terdekat</div>
            <button class="link-btn" data-goto="peta">Buka peta ${ico('chevronRight', 15)}</button>
          </div>
          ${
            terdekat
              ? `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <div style="font-weight:700;">${esc(terdekat.namaLokasi)}</div>
                <div class="small" style="margin-top:2px;">${esc(terdekat.alamat)}</div>
                <div class="small">${esc(terdekat.kabKota)} • Kapasitas ±${terdekat.kapasitas.toLocaleString('id-ID')} jiwa</div>
              </div>
              <span class="tag tag-green">${terdekat.jarakKm} km</span>
            </div>
            <div class="info-grid">
              <div class="info-cell">
                <div class="k">Estimasi Jalan Kaki</div>
                <div class="v">± ${terdekat.estimasiJalanMenit} menit</div>
              </div>
              <div class="info-cell">
                <div class="k">Kategori Lokasi</div>
                <div class="v">${esc(terdekat.kategori)}</div>
              </div>
            </div>
          `
              : ''
          }
        </div>
      </div>

      <!-- Menu Layanan Utama -->
      <div class="grid-3">
        <div class="card" style="cursor:pointer;" data-goto="mitigasi">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <span class="icon-circle">${ico('shield', 18)}</span>
            <strong>Panduan Mitigasi Gempa</strong>
          </div>
          <p class="small">Langkah keselamatan Sebelum, Saat, dan Setelah gempa serta nomor darurat 112 (dapat diakses offline).</p>
        </div>
        <div class="card" style="cursor:pointer;" data-goto="edukasi">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <span class="icon-circle amber">${ico('bookOpen', 18)}</span>
            <strong>Materi Edukasi Ramah Anak</strong>
          </div>
          <p class="small">Cerita bergambar, infografis tas siaga & skala MMI, dan kuis simulasi untuk anak PAUD/TK serta SD.</p>
        </div>
        <div class="card" style="cursor:pointer;" data-goto="aman">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            <span class="icon-circle green">${ico('checkCircle', 18)}</span>
            <strong>Konfirmasi "Saya Aman"</strong>
          </div>
          <p class="small">${
            laporanTerakhir
              ? `Terakhir dilaporkan ${esc(laporanTerakhir.waktuLapor)} (${laporanTerakhir.terkirim ? 'Terkirim' : 'Antre Offline'}).`
              : 'Kirim kabar keselamatan dan koordinat GPS ke kontak darurat keluarga atau sekolah.'
          }</p>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => navigateTo(el.dataset.goto));
    });
    document.getElementById('gotoMitigasiSekolah')?.addEventListener('click', () => {
      appState.mitigasiFilter = { fase: 'Saat', lokasi: 'Sekolah' };
      navigateTo('mitigasi');
    });
  }

  // =========================================================================
  // INFO GEMPA (UC-01)
  // =========================================================================
  function renderInfoGempa(root) {
    const user = window.ProfilController.getPengguna();
    const { utama, riwayat, sumber, latensiMs } = window.GempaController.getCachedState();
    const selected =
      (appState.selectedGempaId && riwayat.find((g) => g.idGempa === appState.selectedGempaId)) || utama || riwayat[0];
    if (selected) appState.selectedGempaId = selected.idGempa;

    const jarakKeUser = selected
      ? window.Models.hitungJarakKm(user.latitude, user.longitude, selected.episenterLat, selected.episenterLng)
      : 0;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Informasi Gempa Bumi</h1>
          <p class="page-subtitle">Sumber: ${esc(sumber)} • Pembaruan terakhir: ${esc(window.Models.BMKG_IntegrationService.lastSync || '-')} ${latensiMs ? `(${latensiMs} ms)` : ''}</p>
        </div>
        <button class="btn btn-sm btn-primary" id="refreshBmkgBtn">${ico('refresh', 15)} Perbarui Data BMKG</button>
      </div>

      ${
        selected
          ? `
        <div class="card" style="margin-bottom:18px;">
          <div class="grid-2" style="align-items:start;">
            <div>
              <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px;">
                <div class="mag-box ${magClass(selected.magnitudo)}">
                  <span>MAG</span>
                  <strong>${selected.magnitudo.toFixed(1)}</strong>
                </div>
                <div>
                  <h2 style="font-size:1.05rem;">${esc(selected.wilayah)}</h2>
                  <div class="small">${esc(selected.tanggal)} • ${esc(selected.jam)}</div>
                </div>
              </div>

              <div class="info-grid">
                <div class="info-cell">
                  <div class="k">Kedalaman Pusat Gempa</div>
                  <div class="v">${selected.kedalamanKm} km</div>
                </div>
                <div class="info-cell">
                  <div class="k">Koordinat Episenter</div>
                  <div class="v">${esc(selected.lintang)}, ${esc(selected.bujur)}</div>
                </div>
                <div class="info-cell">
                  <div class="k">Jarak dari Posisi Anda</div>
                  <div class="v">${jarakKeUser} km</div>
                </div>
                <div class="info-cell">
                  <div class="k">Status Potensi Tsunami</div>
                  <div class="v" style="color:var(--safe);">${esc(selected.potensiTsunami)}</div>
                </div>
              </div>

              <div class="info-cell" style="margin-top:10px;">
                <div class="k">Wilayah Dirasakan (Skala MMI)</div>
                <div class="v" style="font-weight:500;">${esc(selected.dirasakan)}</div>
              </div>
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;">
                <div class="small" style="font-weight:600;">Peta Titik Episenter (Google Maps)</div>
                <a href="https://www.google.com/maps?q=${selected.episenterLat},${selected.episenterLng}" target="_blank" rel="noopener noreferrer" class="link-btn" style="font-size:0.78rem;">Buka di Google Maps ${ico('externalLink', 13)}</a>
              </div>
              <div id="gempaMap" class="map-frame"></div>
            </div>
          </div>
        </div>
      `
          : ''
      }

      <div class="card">
        <div class="card-head">
          <div class="card-title">${ico('clock', 16)} Riwayat Kejadian Gempa (${riwayat.length})</div>
          <span class="small">Pilih kejadian untuk melihat detail dan titik episenter</span>
        </div>
        <div class="list-scroll">
          ${riwayat
            .map((g) => {
              const dist = window.Models.hitungJarakKm(user.latitude, user.longitude, g.episenterLat, g.episenterLng);
              const isSel = selected && g.idGempa === selected.idGempa;
              return `
                <div class="list-row ${isSel ? 'selected' : ''}" data-gempa-id="${esc(g.idGempa)}">
                  <div class="mag-badge ${magClass(g.magnitudo)}">M ${g.magnitudo.toFixed(1)}</div>
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:600;">${esc(g.wilayah)}</div>
                    <div class="small">${esc(g.tanggal)} • ${esc(g.jam)} • Kedalaman ${g.kedalamanKm} km</div>
                    <div class="small">${esc(g.dirasakan)}</div>
                  </div>
                  <span class="tag tag-gray">${dist} km</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('refreshBmkgBtn')?.addEventListener('click', async () => {
      await window.GempaController.getDaftarGempaTerkini(isOfflineNow());
      showToast('Data gempa BMKG telah diperbarui.', 'success');
      renderInfoGempa(root);
    });

    root.querySelectorAll('[data-gempa-id]').forEach((row) => {
      row.addEventListener('click', () => {
        appState.selectedGempaId = row.dataset.gempaId;
        renderInfoGempa(root);
      });
    });

    if (selected) initGempaLeafletMap(selected, user);
  }

  function attachGoogleMapLayers(map) {
    const gmapStreets = L.tileLayer('https://{s}.google.com/vt/lyrs=m&hl=id&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Maps'
    });
    const gmapHybrid = L.tileLayer('https://{s}.google.com/vt/lyrs=y&hl=id&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Maps Satelit'
    });
    const osmFallback = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    });

    gmapStreets.addTo(map);
    L.control
      .layers(
        {
          'Google Maps': gmapStreets,
          'Satelit': gmapHybrid,
          'OpenStreetMap': osmFallback
        },
        null,
        { position: 'topright', collapsed: true }
      )
      .addTo(map);
  }

  function makePinIcon(fillColor, size = 30) {
    const h = Math.round(size * 1.32);
    return L.divIcon({
      className: 'gmap-pin-wrap',
      iconSize: [size, h],
      iconAnchor: [size / 2, h],
      popupAnchor: [0, -h + 4],
      html: `<svg width="${size}" height="${h}" viewBox="0 0 28 37" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,0.32));">
        <path d="M14 1C6.82 1 1 6.82 1 14c0 9.75 13 22 13 22s13-12.25 13-22C27 6.82 21.18 1 14 1z" fill="${fillColor}" stroke="#ffffff" stroke-width="2"/>
        <circle cx="14" cy="13.5" r="4.8" fill="#ffffff"/>
      </svg>`
    });
  }

  function makeGpsDotIcon() {
    return L.divIcon({
      className: 'gmap-pin-wrap',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
      popupAnchor: [0, -10],
      html: '<div class="gmap-gps-dot"></div>'
    });
  }

  function initGempaLeafletMap(gempa, user) {
    const mapEl = document.getElementById('gempaMap');
    if (!mapEl) return;
    if (typeof L === 'undefined') {
      mapEl.innerHTML = `<div style="padding:20px;text-align:center;" class="muted">Peta tidak tersedia saat offline. Episenter: ${esc(gempa.lintang)}, ${esc(gempa.bujur)}</div>`;
      return;
    }

    const map = L.map(mapEl).setView([gempa.episenterLat, gempa.episenterLng], 7);
    appState.leafletGempaMap = map;

    attachGoogleMapLayers(map);

    L.circle([gempa.episenterLat, gempa.episenterLng], {
      color: '#ea4335',
      fillColor: '#ea4335',
      fillOpacity: 0.16,
      weight: 1.8,
      radius: Math.max(25000, gempa.magnitudo * 18000)
    }).addTo(map);

    const epiMarker = L.marker([gempa.episenterLat, gempa.episenterLng], {
      icon: makePinIcon('#d93025', 30)
    })
      .addTo(map)
      .bindPopup(`<strong>Episenter M ${gempa.magnitudo.toFixed(1)}</strong><br/>${esc(gempa.wilayah)}`)
      .openPopup();

    const userMarker = L.marker([user.latitude, user.longitude], {
      icon: makeGpsDotIcon()
    })
      .addTo(map)
      .bindPopup(`<strong>Posisi Anda</strong><br/>${esc(user.lokasiLabel)}`);

    L.polyline(
      [
        [gempa.episenterLat, gempa.episenterLng],
        [user.latitude, user.longitude]
      ],
      { color: '#1a73e8', dashArray: '6, 6', weight: 2.5 }
    ).addTo(map);

    map.fitBounds(L.featureGroup([epiMarker, userMarker]).getBounds().pad(0.35));
  }

  // =========================================================================
  // PETA TITIK KUMPUL AMAN (UC-03)
  // =========================================================================
  function renderPetaEvakuasi(root) {
    const user = window.ProfilController.getPengguna();
    const kabList = window.EvakuasiController.getDaftarKabKota();
    const hasil = window.EvakuasiController.getTitikKumpulTerdekat(user.latitude, user.longitude, appState.petaFilter);
    const totalSemua = window.EvakuasiController.getSemuaTitik().length;
    const selected = (appState.selectedTitikId && hasil.find((t) => t.idTitik === appState.selectedTitikId)) || hasil[0] || null;
    if (selected) appState.selectedTitikId = selected.idTitik;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Peta Titik Kumpul Aman</h1>
          <p class="page-subtitle">Menampilkan ${hasil.length} dari ${totalSemua} titik kumpul aman terverifikasi di Provinsi Jawa Tengah</p>
        </div>
        <button class="btn btn-sm btn-outline" id="btnDeteksiGpsPeta">${ico('crosshair', 15)} Perbarui Lokasi GPS</button>
      </div>

      <div class="card">
        <div class="filter-row">
          <input type="text" class="input" id="searchTitikInput" placeholder="Cari lokasi, alamat, atau kota..." value="${esc(appState.petaFilter.kataKunci)}" style="flex:1;min-width:200px;" />
          <select class="select" id="filterKabSelect">
            ${kabList.map((k) => `<option value="${esc(k)}" ${appState.petaFilter.kabKota === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
          </select>
          <select class="select" id="filterKatSelect">
            ${['Semua', 'Alun-Alun', 'Sekolah / Kampus', 'Stadion / Lapangan', 'Lapangan Terbuka', 'Taman Kota']
              .map((cat) => `<option value="${esc(cat)}" ${appState.petaFilter.kategori === cat ? 'selected' : ''}>${esc(cat)}</option>`)
              .join('')}
          </select>
        </div>

        <div class="grid-2" style="align-items:start;">
          <div>
            <div id="evakuasiMap" class="map-frame tall"></div>
            ${
              selected
                ? `
              <div class="info-cell" style="margin-top:12px;border-left:3px solid var(--safe);">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                  <div>
                    <div style="font-weight:700;">${esc(selected.namaLokasi)}</div>
                    <div class="small">${esc(selected.alamat)} (${esc(selected.kabKota)})</div>
                  </div>
                  <span class="tag tag-green">${selected.jarakKm} km • ±${selected.estimasiJalanMenit} mnt jalan</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
                  <div class="small">
                    Kapasitas: ${selected.kapasitas.toLocaleString('id-ID')} jiwa • Fasilitas: ${esc(selected.fasilitas.join(', '))}
                  </div>
                  <a href="https://www.google.com/maps/dir/?api=1&origin=${user.latitude},${user.longitude}&destination=${selected.latitude},${selected.longitude}&travelmode=walking" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-primary">${ico('navigation', 14)} Buka Rute di Google Maps</a>
                </div>
              </div>
            `
                : ''
            }
          </div>

          <div>
            <div class="small" style="margin-bottom:8px;font-weight:600;">Daftar Lokasi Terdekat</div>
            <div class="list-scroll" style="max-height:500px;">
              ${
                hasil.length
                  ? hasil
                      .map((tk) => {
                        const isAct = selected && tk.idTitik === selected.idTitik;
                        return `
                          <div class="list-row ${isAct ? 'selected' : ''}" data-tk-id="${esc(tk.idTitik)}" style="flex-direction:column;align-items:stretch;gap:4px;">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                              <div style="font-weight:600;">${esc(tk.namaLokasi)}</div>
                              <span class="tag ${tk.jarakKm <= 5 ? 'tag-green' : 'tag-blue'}">${tk.jarakKm} km</span>
                            </div>
                            <div class="small">${esc(tk.kabKota)} • ${esc(tk.kategori)}</div>
                            <div class="small" style="display:flex;justify-content:space-between;">
                              <span>Jalan kaki ±${tk.estimasiJalanMenit} mnt</span>
                              <span>Kapasitas ${tk.kapasitas.toLocaleString('id-ID')}</span>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
                  : `<p class="muted">Tidak ada lokasi yang cocok dengan filter pencarian.</p>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('searchTitikInput')?.addEventListener('input', (e) => {
      appState.petaFilter.kataKunci = e.target.value;
      renderPetaEvakuasi(root);
    });
    document.getElementById('filterKabSelect')?.addEventListener('change', (e) => {
      appState.petaFilter.kabKota = e.target.value;
      renderPetaEvakuasi(root);
    });
    document.getElementById('filterKatSelect')?.addEventListener('change', (e) => {
      appState.petaFilter.kategori = e.target.value;
      renderPetaEvakuasi(root);
    });
    document.getElementById('btnDeteksiGpsPeta')?.addEventListener('click', async () => {
      const res = await window.ProfilController.deteksiGPS();
      showToast(res.pesan, res.ok ? 'success' : 'warning');
      renderPetaEvakuasi(root);
    });

    root.querySelectorAll('[data-tk-id]').forEach((el) => {
      el.addEventListener('click', () => {
        appState.selectedTitikId = el.dataset.tkId;
        renderPetaEvakuasi(root);
      });
    });

    initEvakuasiLeafletMap(hasil, selected, user);
  }

  function initEvakuasiLeafletMap(daftarTitik, selected, user) {
    const mapEl = document.getElementById('evakuasiMap');
    if (!mapEl) return;
    if (typeof L === 'undefined') {
      mapEl.innerHTML = `<div style="padding:20px;text-align:center;" class="muted">Peta tidak tersedia saat offline.</div>`;
      return;
    }

    const center = selected ? [selected.latitude, selected.longitude] : [user.latitude, user.longitude];
    const map = L.map(mapEl).setView(center, 13);
    appState.leafletEvakMap = map;

    attachGoogleMapLayers(map);

    const userMarker = L.marker([user.latitude, user.longitude], {
      icon: makeGpsDotIcon()
    })
      .addTo(map)
      .bindPopup(`<strong>Posisi Anda</strong><br/>${esc(user.lokasiLabel)}`);

    daftarTitik.forEach((tk) => {
      const isSel = selected && tk.idTitik === selected.idTitik;
      const m = L.marker([tk.latitude, tk.longitude], {
        icon: makePinIcon(isSel ? '#188038' : '#34a853', isSel ? 32 : 23),
        zIndexOffset: isSel ? 500 : 0
      }).addTo(map);

      m.bindPopup(
        `<strong>${esc(tk.namaLokasi)}</strong><br/>${esc(tk.kabKota)}<br/>Jarak: ${tk.jarakKm} km (±${tk.estimasiJalanMenit} mnt jalan)<br/><a href="https://www.google.com/maps/dir/?api=1&origin=${user.latitude},${user.longitude}&destination=${tk.latitude},${tk.longitude}&travelmode=walking" target="_blank" rel="noopener noreferrer">Buka Rute Google Maps</a>`
      );
      m.on('click', () => {
        if (appState.selectedTitikId !== tk.idTitik) {
          appState.selectedTitikId = tk.idTitik;
          renderPetaEvakuasi(document.getElementById('appView'));
        }
      });
      if (isSel) m.openPopup();
    });

    if (selected) {
      const route = L.polyline(
        [
          [user.latitude, user.longitude],
          [selected.latitude, selected.longitude]
        ],
        { color: '#1a73e8', weight: 4, opacity: 0.9, dashArray: '8, 6' }
      ).addTo(map);
      map.fitBounds(route.getBounds().pad(0.42));
    } else {
      map.setView([user.latitude, user.longitude], 10);
      userMarker.openPopup();
    }
  }

  // =========================================================================
  // PANDUAN MITIGASI (UC-04)
  // =========================================================================
  function renderMitigasi(root) {
    const { fase, lokasi } = appState.mitigasiFilter;
    const panduanList = window.MitigasiController.getDetailPanduan(fase, lokasi);
    const checklistState = window.MitigasiController.getChecklistState();
    const nomorDarurat = window.MitigasiController.getNomorDarurat();

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Panduan Mitigasi Gempa</h1>
          <p class="page-subtitle">Prosedur keselamatan Sebelum, Saat, dan Setelah gempa — tersimpan lokal untuk akses offline.</p>
        </div>
        <span class="tag tag-green">${ico('check', 14)} Tersedia Offline</span>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="filter-row" style="justify-content:space-between;margin-bottom:0;">
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Fase Waktu</div>
            <div class="seg-group" id="fasePills">
              ${['Semua', 'Sebelum', 'Saat', 'Setelah']
                .map((f) => `<button class="seg-btn ${fase === f ? 'active' : ''}" data-fase="${f}">${f === 'Semua' ? 'Semua Fase' : f + ' Gempa'}</button>`)
                .join('')}
            </div>
          </div>
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Lokasi</div>
            <div class="seg-group" id="lokasiPills">
              ${['Semua', 'Rumah', 'Sekolah', 'Tempat Umum']
                .map((l) => `<button class="seg-btn ${lokasi === l ? 'active' : ''}" data-lokasi="${l}">${l}</button>`)
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:18px;">
        ${panduanList
          .map((p) => {
            const tagCls = p.fase === 'Sebelum' ? 'tag-blue' : p.fase === 'Saat' ? 'tag-red' : 'tag-green';
            return `
              <article class="card">
                <div style="display:flex;gap:10px;align-items:flex-start;margin-bottom:8px;">
                  <span class="icon-circle ${p.fase === 'Saat' ? 'red' : p.fase === 'Setelah' ? 'green' : ''}">${ico(p.icon, 18)}</span>
                  <div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                      <span class="tag ${tagCls}">${esc(p.fase)} Gempa</span>
                      <span class="tag tag-gray">${esc(p.kategoriLokasi)}</span>
                    </div>
                    <h2 style="font-size:0.98rem;">${esc(p.judul)}</h2>
                  </div>
                </div>
                <p class="muted">${esc(p.ringkasan)}</p>
                <ol class="step-list">
                  ${p.kontenLangkah
                    .map((step, idx) => `<li><span class="step-num">${idx + 1}</span><span>${esc(step)}</span></li>`)
                    .join('')}
                </ol>
                <div class="checklist-panel">
                  <div class="small" style="font-weight:600;margin-bottom:4px;color:var(--text);">Daftar Periksa:</div>
                  ${p.checklist
                    .map((item, idx) => {
                      const key = `${p.idPanduan}_${idx}`;
                      return `
                        <label class="check-item">
                          <input type="checkbox" data-mit-id="${esc(p.idPanduan)}" data-mit-idx="${idx}" ${checklistState[key] ? 'checked' : ''} />
                          <span>${esc(item)}</span>
                        </label>
                      `;
                    })
                    .join('')}
                </div>
              </article>
            `;
          })
          .join('')}
      </div>

      <div class="card">
        <div class="card-head">
          <div class="card-title">${ico('phone', 16)} Nomor Darurat Resmi</div>
          <span class="small">Layanan 24 jam (dapat diakses saat offline)</span>
        </div>
        <div class="grid-3">
          ${nomorDarurat
            .map(
              (n) => `
            <div class="info-cell" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <div style="font-weight:600;font-size:0.88rem;">${esc(n.nama)}</div>
                <div class="small">${esc(n.keterangan)}</div>
              </div>
              <a href="tel:${esc(n.nomor.replace(/[^0-9+]/g, ''))}" class="btn btn-sm btn-outline" style="white-space:nowrap;">${ico('phone', 13)} ${esc(n.nomor)}</a>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('#fasePills .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.mitigasiFilter.fase = btn.dataset.fase;
        renderMitigasi(root);
      });
    });
    root.querySelectorAll('#lokasiPills .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.mitigasiFilter.lokasi = btn.dataset.lokasi;
        renderMitigasi(root);
      });
    });
    root.querySelectorAll('input[data-mit-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        window.MitigasiController.toggleChecklist(cb.dataset.mitId, Number(cb.dataset.mitIdx));
      });
    });
  }

  // =========================================================================
  // EDUKASI ANAK (UC-05)
  // =========================================================================
  function renderEdukasi(root) {
    const user = window.ProfilController.getPengguna();
    const { usia, media } = appState.edukasiFilter;
    const modulList = window.EdukasiController.getDaftarModulAnak(usia, media);
    const skorTerakhir = window.EdukasiController.getSkorKuis();

    const modeHint =
      user.modePengguna === 'Masyarakat Umum'
        ? `
        <div class="shortcut-row">
          <div class="small">Materi ini ditujukan bagi <strong>Guru/Sekolah</strong> dan <strong>Orang Tua</strong> untuk mendampingi anak. Anda tetap dapat membuka pratinjau atau langsung ganti mode.</div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-sm btn-outline" id="switchGuruFromEdu">Mode Guru</button>
            <button class="btn btn-sm btn-outline" id="switchOrtuFromEdu">Mode Orang Tua</button>
          </div>
        </div>`
        : '';

    const mediaIcon = (t) => (t === 'Komik/Cerita' ? 'bookOpen' : t === 'Infografis' ? 'image' : 'helpCircle');

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Materi Edukasi Ramah Anak</h1>
          <p class="page-subtitle">Bahan ajar kebencanaan dengan bahasa sederhana, cerita bergambar, infografis, dan kuis untuk PAUD/TK & SD.</p>
        </div>
        ${skorTerakhir ? `<span class="tag tag-green">${ico('award', 14)} Skor Kuis: ${skorTerakhir.skor}/${skorTerakhir.total} (${skorTerakhir.persen}%)</span>` : ''}
      </div>

      ${modeHint}

      <div class="card" style="margin-bottom:16px;">
        <div class="filter-row" style="justify-content:space-between;margin-bottom:0;">
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Jenjang Usia</div>
            <div class="seg-group" id="usiaPills">
              ${['Semua', 'PAUD/TK', 'SD'].map((u) => `<button class="seg-btn ${usia === u ? 'active' : ''}" data-usia="${u}">${u}</button>`).join('')}
            </div>
          </div>
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Jenis Media</div>
            <div class="seg-group" id="mediaPills">
              ${['Semua', 'Komik/Cerita', 'Infografis', 'Kuis Simulasi']
                .map((m) => `<button class="seg-btn ${media === m ? 'active' : ''}" data-media="${m}">${m}</button>`)
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-3">
        ${modulList
          .map(
            (m) => `
          <article class="edu-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="tag tag-blue">${ico(mediaIcon(m.tipeMedia), 13)} ${esc(m.jenjangUsia)} • ${esc(m.tipeMedia)}</span>
              <span class="small">${esc(m.durasi)}</span>
            </div>
            <h2 style="font-size:0.98rem;line-height:1.35;">${esc(m.judulModul)}</h2>
            <p class="muted" style="flex:1;">${esc(m.deskripsi)}</p>
            <div style="display:flex;gap:8px;margin-top:4px;">
              <button class="btn btn-primary btn-sm" style="flex:1;" data-open-modul="${esc(m.idMateri)}">
                ${m.tipeMedia === 'Kuis Simulasi' ? 'Mulai Kuis' : 'Buka Materi'}
              </button>
              <button class="btn btn-outline btn-sm" data-offline-modul="${esc(m.idMateri)}" title="Simpan untuk akses offline">
                ${m.tersimpanOffline ? ico('check', 14) + ' Tersimpan' : ico('download', 14) + ' Simpan'}
              </button>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    document.getElementById('switchGuruFromEdu')?.addEventListener('click', () => {
      window.ProfilController.simpanModePengguna('Guru/Sekolah');
      applyUserModeHeader();
      showToast('Mode diubah ke Guru/Sekolah.', 'success');
      renderEdukasi(root);
    });
    document.getElementById('switchOrtuFromEdu')?.addEventListener('click', () => {
      window.ProfilController.simpanModePengguna('Orang Tua');
      applyUserModeHeader();
      showToast('Mode diubah ke Orang Tua.', 'success');
      renderEdukasi(root);
    });

    root.querySelectorAll('#usiaPills .seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        appState.edukasiFilter.usia = b.dataset.usia;
        renderEdukasi(root);
      });
    });
    root.querySelectorAll('#mediaPills .seg-btn').forEach((b) => {
      b.addEventListener('click', () => {
        appState.edukasiFilter.media = b.dataset.media;
        renderEdukasi(root);
      });
    });
    root.querySelectorAll('[data-open-modul]').forEach((btn) => {
      btn.addEventListener('click', () => openEdukasiModal(btn.dataset.openModul));
    });
    root.querySelectorAll('[data-offline-modul]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = window.EdukasiController.toggleUnduhOffline(btn.dataset.offlineModul);
        showToast(saved ? 'Modul disimpan untuk akses offline.' : 'Modul dihapus dari penyimpanan offline.', 'info');
        renderEdukasi(root);
      });
    });
  }

  function openEdukasiModal(idMateri) {
    const modul = window.EdukasiController.getKontenModul(idMateri);
    if (!modul) return;
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    if (modul.slides) {
      let idx = 0;
      const renderSlide = () => {
        const s = modul.slides[idx];
        const slideKey = `${modul.idMateri}_${idx}`;
        const pakaiNeural = window.EdukasiController.hasNeuralAudio(slideKey);
        const suaraList = window.EdukasiController.getDaftarSuaraIndonesia();
        const suaraAktif = window.EdukasiController.pilihSuaraTerbaik();
        const cleanVoiceLabel = (name) =>
          name
            .replace(/Microsoft\s+/i, '')
            .replace(/\s*-\s*Indonesian.*$/i, '')
            .replace(/Online\s*\(Natural\)/i, '(Natural)')
            .trim();

        box.innerHTML = `
          <div class="card-head">
            <div>
              <span class="tag tag-blue">${esc(modul.jenjangUsia)} • ${esc(modul.tipeMedia)}</span>
              <h2 style="font-size:1.08rem;margin-top:4px;">${esc(modul.judulModul)}</h2>
            </div>
            <button class="btn btn-sm btn-outline" id="closeEduModalBtn">${ico('x', 15)} Tutup</button>
          </div>
          <div class="story-box">${s.svg}</div>
          <h3 style="font-size:1rem;margin-bottom:6px;">${esc(s.judul)}</h3>
          <p style="margin-bottom:12px;">${esc(s.narasi)}</p>
          <div class="info-cell safety-note-box" style="margin-bottom:14px;">
            <div class="k" style="color:var(--safe);font-weight:600;">Pesan Keselamatan</div>
            <div class="v">${esc(s.pesanKunci)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-outline" id="speakSlideBtn">${ico('volume2', 15)} Bacakan Narasi</button>
              ${
                pakaiNeural
                  ? `<span class="tag tag-blue">Suara Neural Ceria</span>`
                  : suaraList.length > 1
                  ? `<select class="select" id="voiceSelect" style="padding:5px 8px;font-size:0.78rem;max-width:190px;" title="Pilih suara narasi Bahasa Indonesia">
                      ${suaraList
                        .map(
                          (v) =>
                            `<option value="${esc(v.name)}" ${suaraAktif && suaraAktif.name === v.name ? 'selected' : ''}>${esc(cleanVoiceLabel(v.name))}</option>`
                        )
                        .join('')}
                    </select>`
                  : suaraAktif
                  ? `<span class="small">Suara: ${esc(cleanVoiceLabel(suaraAktif.name))}</span>`
                  : ''
              }
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="btn btn-sm btn-outline" id="prevSlideBtn" ${idx === 0 ? 'disabled' : ''}>${ico('chevronLeft', 15)} Sebelumnya</button>
              <span class="small"><strong>${idx + 1}</strong> / ${modul.slides.length}</span>
              <button class="btn btn-sm btn-primary" id="nextSlideBtn">${idx === modul.slides.length - 1 ? 'Selesai' : 'Lanjut ' + ico('chevronRight', 15)}</button>
            </div>
          </div>
        `;
        document.getElementById('closeEduModalBtn').onclick = closeGeneralModal;
        const speakBtn = document.getElementById('speakSlideBtn');
        const voiceSelect = document.getElementById('voiceSelect');

        if (voiceSelect) {
          voiceSelect.onchange = () => {
            window.EdukasiController.setPilihanSuara(voiceSelect.value);
            if (window.EdukasiController.sedangBerbicara()) {
              window.EdukasiController.hentikanNarasiAudio();
              speakBtn.innerHTML = `${ico('volume2', 15)} Bacakan Narasi`;
            }
            showToast(`Suara narasi diubah ke ${cleanVoiceLabel(voiceSelect.value)}.`, 'info');
          };
        }

        speakBtn.onclick = () => {
          if (window.EdukasiController.sedangBerbicara()) {
            window.EdukasiController.hentikanNarasiAudio();
            speakBtn.innerHTML = `${ico('volume2', 15)} Bacakan Narasi`;
            return;
          }
          const ok = window.EdukasiController.bacaNarasiAudio(
            [s.judul, s.narasi, `Pesan keselamatan: ${s.pesanKunci}`],
            (playing) => {
              const btnNow = document.getElementById('speakSlideBtn');
              if (!btnNow) return;
              btnNow.innerHTML = playing
                ? `${ico('volumeX', 15)} Hentikan Suara`
                : `${ico('volume2', 15)} Bacakan Narasi`;
            },
            slideKey
          );
          if (!ok) showToast('Browser tidak mendukung fitur narasi suara.', 'warning');
        };
        document.getElementById('prevSlideBtn').onclick = () => {
          window.EdukasiController.hentikanNarasiAudio();
          if (idx > 0) {
            idx -= 1;
            renderSlide();
          }
        };
        document.getElementById('nextSlideBtn').onclick = () => {
          window.EdukasiController.hentikanNarasiAudio();
          if (idx < modul.slides.length - 1) {
            idx += 1;
            renderSlide();
          } else {
            showToast('Modul cerita telah selesai dibaca.', 'success');
            closeGeneralModal();
          }
        };
      };
      renderSlide();
      return;
    }

    if (modul.infografis) {
      box.classList.add('modal-wide');
      const isMmi = modul.infografis.some((i) => !!i.level);
      const footerTip = isMmi
        ? 'Jika guncangan mencapai skala MMI V ke atas, segera lakukan Merunduk – Berlindung – Berpegangan (Drop–Cover–Hold On).'
        : 'Periksa kelengkapan dan tanggal kedaluwarsa isi Tas Siaga Anak bersama keluarga setiap 6 bulan sekali.';

      box.innerHTML = `
        <div class="infografis-header-bar">
          <span class="tag tag-blue">${esc(modul.jenjangUsia)} • Infografis</span>
          <button class="btn btn-sm btn-outline" id="closeEduModalBtn">${ico('x', 15)} Tutup</button>
        </div>
        <h2 class="infografis-modal-title">${esc(modul.judulModul)}</h2>
        <p class="infografis-modal-sub">${esc(modul.deskripsi)}</p>
        <div class="infografis-grid">
          ${modul.infografis
            .map((item, idx) => {
              const cls = item.level === 'high' ? 'red' : item.level === 'warn' || item.level === 'med' ? 'amber' : item.level === 'low' ? 'green' : '';
              const levelBorder = item.level ? `level-${item.level}` : '';
              const badgeNum = isMmi ? `T${idx + 1}` : `0${idx + 1}`;
              return `
                <div class="infografis-item ${levelBorder}">
                  <div class="infografis-top">
                    <span class="infografis-icon ${cls}">${ico(item.ikon || 'info', 18)}</span>
                    <div class="infografis-title">${esc(item.judul)}</div>
                    <span class="infografis-num">${badgeNum}</span>
                  </div>
                  <p class="infografis-desc">${esc(item.detail)}</p>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="info-cell safety-note-box" style="margin-top:16px;padding:12px 16px;">
          <div class="k" style="color:var(--safe);font-weight:700;margin-bottom:3px;">Catatan Penting</div>
          <div class="v" style="font-weight:500;font-size:0.83rem;line-height:1.45;">${esc(footerTip)}</div>
        </div>
      `;
      document.getElementById('closeEduModalBtn').onclick = closeGeneralModal;
      return;
    }

    if (modul.kuis) {
      let qIdx = 0;
      let skor = 0;
      let answered = false;

      const renderQuiz = () => {
        if (qIdx >= modul.kuis.length) {
          const hasil = window.EdukasiController.simpanSkorKuis(skor, modul.kuis.length);
          box.innerHTML = `
            <div style="text-align:center;padding:16px 6px;">
              <span class="icon-circle green" style="width:52px;height:52px;margin-bottom:10px;">${ico('award', 26)}</span>
              <h2 style="margin-bottom:6px;">Kuis Simulasi Selesai</h2>
              <p class="muted">Jawaban benar: <strong>${hasil.skor} dari ${hasil.total}</strong> pertanyaan (${hasil.persen}%).</p>
              <div class="info-cell" style="margin:14px auto;max-width:400px;background:var(--safe-soft);border-color:#bbf7d0;">
                <strong>Hasil Evaluasi Pemahaman Anak</strong>
                <div class="small">Anak telah memahami langkah perlindungan diri dan evakuasi ke titik kumpul aman.</div>
              </div>
              <div style="display:flex;gap:10px;justify-content:center;">
                <button class="btn btn-primary" id="retryQuizBtn">${ico('refresh', 15)} Ulangi Kuis</button>
                <button class="btn btn-outline" id="finishQuizBtn">Tutup</button>
              </div>
            </div>
          `;
          document.getElementById('retryQuizBtn').onclick = () => {
            qIdx = 0;
            skor = 0;
            answered = false;
            renderQuiz();
          };
          document.getElementById('finishQuizBtn').onclick = () => {
            closeGeneralModal();
            if (appState.currentView === 'edukasi') renderCurrentView();
          };
          return;
        }

        const q = modul.kuis[qIdx];
        answered = false;
        box.innerHTML = `
          <div class="card-head">
            <div>
              <span class="tag tag-blue">Pertanyaan ${qIdx + 1} dari ${modul.kuis.length}</span>
              <h2 style="font-size:1.05rem;margin-top:4px;">${esc(modul.judulModul)}</h2>
            </div>
            <button class="btn btn-sm btn-outline" id="closeEduModalBtn">${ico('x', 15)} Tutup</button>
          </div>
          <p style="font-weight:600;margin-bottom:14px;">${esc(q.pertanyaan)}</p>
          <div>
            ${q.opsi
              .map((opt, i) => `<button class="quiz-opt" data-opt-idx="${i}">${String.fromCharCode(65 + i)}. ${esc(opt)}</button>`)
              .join('')}
          </div>
          <div id="quizFeedback" style="margin-top:8px;"></div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px;">
            <button class="btn btn-primary" id="nextQuizBtn" style="display:none;">
              ${qIdx === modul.kuis.length - 1 ? 'Lihat Hasil' : 'Lanjut'}
            </button>
          </div>
        `;
        document.getElementById('closeEduModalBtn').onclick = closeGeneralModal;

        box.querySelectorAll('.quiz-opt').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const chosen = Number(btn.dataset.optIdx);
            const benar = chosen === q.jawabanBenar;
            if (benar) skor += 1;

            box.querySelectorAll('.quiz-opt').forEach((b) => {
              b.disabled = true;
              const iOpt = Number(b.dataset.optIdx);
              if (iOpt === q.jawabanBenar) b.classList.add('correct');
              else if (iOpt === chosen && !benar) b.classList.add('wrong');
            });

            document.getElementById('quizFeedback').innerHTML = `
              <div class="info-cell" style="background:${benar ? 'var(--safe-soft)' : 'var(--warn-soft)'};">
                <strong>${benar ? 'Jawaban Benar' : 'Kurang Tepat'}</strong>
                <div class="small" style="margin-top:2px;color:var(--text);">${esc(q.penjelasan)}</div>
              </div>
            `;
            document.getElementById('nextQuizBtn').style.display = 'inline-flex';
          });
        });

        document.getElementById('nextQuizBtn').onclick = () => {
          qIdx += 1;
          renderQuiz();
        };
      };
      renderQuiz();
    }
  }

  // =========================================================================
  // KONFIRMASI KESELAMATAN 'SAYA AMAN' (UC-07)
  // =========================================================================
  function renderSayaAman(root) {
    const user = window.ProfilController.getPengguna();
    const kontak = window.ProfilController.getKontakDarurat();
    const riwayat = window.SafetyController.getRiwayatLaporan();
    const outboxCount = window.SafetyController.getJumlahOutbox();

    const presetCatatan =
      user.modePengguna === 'Guru/Sekolah'
        ? [
            'Seluruh siswa dan guru aman di titik kumpul sekolah.',
            'Evakuasi kelas selesai, menunggu penjemputan wali murid.',
            'Kondisi sekolah aman, tidak ada korban luka.'
          ]
        : [
            'Saya dan keluarga dalam kondisi aman setelah gempa.',
            'Sudah berada di titik kumpul aman terdekat.',
            'Kondisi aman, komunikasi sementara lewat aplikasi ini.'
          ];

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Konfirmasi Keselamatan ("Saya Aman")</h1>
          <p class="page-subtitle">Kirim status keselamatan beserta lokasi GPS ke kontak darurat tanpa membebani jaringan panggilan seluler.</p>
        </div>
      </div>

      <section class="safe-banner">
        <div>
          <div class="safe-banner-title">Kirim Kabar Keselamatan Cepat</div>
          <div class="safe-banner-sub">
            Pelapor: ${esc(user.nama)} (${esc(user.modePengguna)}) • Koordinat: ${user.latitude}, ${user.longitude}
          </div>
        </div>
        <button class="btn btn-safe btn-lg" id="quickSendSafeBtn">${ico('checkCircle', 18)} Kirim "Saya Aman"</button>
      </section>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('send', 16)} Pesan & Kontak Darurat</div>
            <button class="btn btn-sm btn-outline" id="btnRefreshGpsAman">${ico('crosshair', 14)} Perbarui GPS</button>
          </div>

          <label class="small" style="font-weight:600;display:block;">Catatan Kondisi Singkat (Opsional):</label>
          <div class="chip-list">
            ${presetCatatan.map((c) => `<button type="button" class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          <textarea id="catatanAmanInput" class="textarea" placeholder="Tulis kondisi singkat Anda atau lokasi titik kumpul..."></textarea>

          <div class="divider"></div>
          <div class="small" style="font-weight:600;margin-bottom:8px;">Kontak Darurat Penerima (${kontak.length}):</div>
          <div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px;">
            ${kontak
              .map(
                (k) => `
              <label class="info-cell" style="display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;">
                <div style="display:flex;align-items:center;gap:9px;">
                  <input type="checkbox" class="penerima-cb" value="${esc(k.id)}" checked />
                  <div>
                    <div style="font-weight:600;font-size:0.88rem;">${esc(k.nama)}</div>
                    <div class="small">${esc(k.hubungan)} • ${esc(k.telepon)}</div>
                  </div>
                </div>
                <button type="button" class="icon-btn" style="width:30px;height:30px;" data-del-kontak="${esc(k.id)}" title="Hapus kontak">${ico('trash', 14)}</button>
              </label>
            `
              )
              .join('')}
          </div>

          <button class="btn btn-safe" style="width:100%;" id="submitFormSafeBtn">${ico('send', 15)} Kirim Konfirmasi Keselamatan</button>

          <details style="margin-top:14px;border-top:1px solid var(--border);padding-top:12px;">
            <summary style="cursor:pointer;font-weight:600;font-size:0.88rem;color:var(--primary);">Tambah Kontak Darurat</summary>
            <form id="addKontakForm" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
              <input class="input" name="nama" placeholder="Nama kontak (mis. Ayah / Wali Kelas)" required />
              <div style="display:flex;gap:8px;">
                <input class="input" name="hubungan" placeholder="Hubungan" style="flex:1;" required />
                <input class="input" name="telepon" placeholder="No. Telepon" style="flex:1;" required />
              </div>
              <button class="btn btn-sm btn-primary" type="submit">${ico('plus', 14)} Simpan Kontak</button>
            </form>
          </details>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('clipboard', 16)} Riwayat Pelaporan</div>
            ${
              outboxCount > 0
                ? `<button class="btn btn-sm btn-outline" id="syncOutboxBtn">${ico('refresh', 14)} Sinkronkan ${outboxCount} Antrean</button>`
                : `<span class="tag tag-green">Tersinkron</span>`
            }
          </div>

          ${
            riwayat.length
              ? `
            <div style="display:flex;flex-direction:column;gap:9px;">
              ${riwayat
                .map(
                  (l) => `
                <div class="info-cell" style="border-left:3px solid ${l.terkirim ? 'var(--safe)' : 'var(--warn)'};">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong>${esc(l.status)} — ${esc(l.namaPengguna)}</strong>
                    <span class="tag ${l.terkirim ? 'tag-green' : 'tag-amber'}">${l.terkirim ? 'Terkirim' : 'Outbox Offline'}</span>
                  </div>
                  <div style="font-size:0.88rem;margin:5px 0;">"${esc(l.catatan)}"</div>
                  <div class="small">${esc(l.waktuLapor)} ${l.waktuSinkron ? `(Terkirim ${esc(l.waktuSinkron)})` : ''}</div>
                  <div class="small">GPS: ${l.lokasiLat}, ${l.lokasiLng} • Penerima: ${esc(l.penerima.join(', ') || '-')}</div>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<p class="muted">Belum ada laporan keselamatan yang dikirim.</p>`
          }
        </div>
      </div>
    `;

    root.querySelectorAll('[data-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('catatanAmanInput').value = chip.dataset.chip;
      });
    });

    const handleSendSafe = () => {
      setSystemState('Safety_Confirmation');
      const catatan = document.getElementById('catatanAmanInput').value;
      const penerimaIds = Array.from(root.querySelectorAll('.penerima-cb:checked')).map((cb) => cb.value);
      const res = window.SafetyController.buatLaporanAman({
        catatan,
        penerimaIds,
        isSimulatedOffline: appState.simulatedOffline
      });
      showToast(res.pesan, res.status === 'terkirim' ? 'success' : 'warning');
      updateBadges();
      renderSayaAman(root);
      setTimeout(() => setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring'), 1800);
    };

    document.getElementById('quickSendSafeBtn')?.addEventListener('click', handleSendSafe);
    document.getElementById('submitFormSafeBtn')?.addEventListener('click', handleSendSafe);
    document.getElementById('btnRefreshGpsAman')?.addEventListener('click', async () => {
      const res = await window.ProfilController.deteksiGPS();
      showToast(res.pesan, res.ok ? 'success' : 'warning');
      renderSayaAman(root);
    });
    document.getElementById('addKontakForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      window.ProfilController.tambahKontakDarurat({
        nama: fd.get('nama'),
        hubungan: fd.get('hubungan'),
        telepon: fd.get('telepon')
      });
      showToast('Kontak darurat ditambahkan.', 'success');
      renderSayaAman(root);
    });
    root.querySelectorAll('[data-del-kontak]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        window.ProfilController.hapusKontakDarurat(btn.dataset.delKontak);
        showToast('Kontak darurat dihapus.', 'info');
        renderSayaAman(root);
      });
    });
    document.getElementById('syncOutboxBtn')?.addEventListener('click', () => {
      if (isOfflineNow()) {
        showToast('Perangkat masih luring. Pulihkan koneksi terlebih dahulu.', 'warning');
        return;
      }
      const n = window.SafetyController.sinkronkanOutbox();
      showToast(`${n} laporan keselamatan dari antrean offline berhasil dikirim.`, 'success');
      renderSayaAman(root);
    });
  }

  // =========================================================================
  // MODE PENGGUNA, PENGATURAN, SIMULASI & ADMIN (UC-06)
  // =========================================================================
  function renderModePengaturan(root) {
    const user = window.ProfilController.getPengguna();
    const modes = [
      {
        id: 'Masyarakat Umum',
        icon: 'user',
        desc: 'Pemantauan gempa terkini BMKG, peringatan dini berbasis lokasi, peta titik kumpul aman, dan panduan mitigasi.'
      },
      {
        id: 'Guru/Sekolah',
        icon: 'graduationCap',
        desc: 'Dilengkapi pintasan evakuasi sekolah, bahan ajar edukasi ramah anak untuk siswa, dan laporan keselamatan ke orang tua.'
      },
      {
        id: 'Orang Tua',
        icon: 'users',
        desc: 'Dilengkapi pintasan kabar keluarga "Saya Aman", manajemen kontak darurat keluarga/sekolah, serta cerita edukasi anak.'
      }
    ];

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Mode Pengguna & Pengaturan</h1>
          <p class="page-subtitle">Sesuaikan peran penggunaan, lokasi pantau Jawa Tengah, serta batas peringatan dini gempa.</p>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-head">
          <div class="card-title">${ico('users', 16)} Pilih Mode Pengguna</div>
          <span class="tag tag-blue">Aktif: ${esc(user.modePengguna)}</span>
        </div>
        <div class="grid-3">
          ${modes
            .map(
              (m) => `
            <div class="mode-option ${user.modePengguna === m.id ? 'active' : ''}" data-select-mode="${esc(m.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="icon-circle">${ico(m.icon, 18)}</span>
                ${user.modePengguna === m.id ? '<span class="tag tag-blue">Aktif</span>' : ''}
              </div>
              <strong style="font-size:0.98rem;">${esc(m.id)}</strong>
              <p class="small">${esc(m.desc)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('sliders', 16)} Lokasi & Preferensi Notifikasi</div>
          </div>

          <form id="profilForm" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="small" style="font-weight:600;display:block;margin-bottom:4px;">Nama Pengguna / Instansi</label>
              <input class="input" style="width:100%;" name="nama" value="${esc(user.nama)}" required />
            </div>

            <div>
              <label class="small" style="font-weight:600;display:block;margin-bottom:4px;">Kota / Kabupaten di Jawa Tengah</label>
              <div style="display:flex;gap:8px;">
                <select class="select" id="presetKotaSelect" style="flex:1;">
                  <option value="">-- Pilih Lokasi Jawa Tengah --</option>
                  ${window.ProfilController.KOTA_PRESET_JATENG.map(
                    (k) => `<option value="${k.lat},${k.lng}|${esc(k.nama)}">${esc(k.nama)}</option>`
                  ).join('')}
                </select>
                <button type="button" class="btn btn-sm btn-outline" id="btnGpsProfil">${ico('crosshair', 14)} GPS</button>
              </div>
              <div class="small" style="margin-top:4px;">Aktif: ${esc(user.lokasiLabel)} (${user.latitude}, ${user.longitude})</div>
            </div>

            <div>
              <label class="small" style="font-weight:600;display:flex;justify-content:space-between;">
                <span>Batas Minimum Magnitudo Notifikasi</span>
                <strong id="magSliderVal">M ${Number(user.batasMagnitudo).toFixed(1)}</strong>
              </label>
              <input type="range" name="batasMagnitudo" min="3.0" max="7.0" step="0.1" value="${user.batasMagnitudo}" style="width:100%;" id="magSlider" />
            </div>

            <div>
              <label class="small" style="font-weight:600;display:flex;justify-content:space-between;">
                <span>Radius Peringatan Dini</span>
                <strong id="radSliderVal">${user.radiusKm} km</strong>
              </label>
              <input type="range" name="radiusKm" min="50" max="500" step="25" value="${user.radiusKm}" style="width:100%;" id="radSlider" />
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
              <button type="button" class="btn btn-outline" id="btnIzinNotif">${ico('bell', 15)} Izin Notifikasi Browser</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-head">
            <div class="card-title">${ico('database', 16)} Pengujian Demo & Kelola Data (Admin)</div>
          </div>
          <p class="muted" style="margin-bottom:12px;">
            Alat bantu untuk menguji peringatan dini gempa BMKG, mode luring (offline), serta pengelolaan data titik kumpul aman Jawa Tengah.
          </p>

          <div style="display:flex;flex-direction:column;gap:9px;">
            <div class="info-cell" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <div style="font-weight:600;font-size:0.88rem;">Tema Tampilan Aplikasi</div>
                <div class="small">Pilih tampilan Terang atau Gelap</div>
              </div>
              <div class="seg-group">
                <button type="button" class="seg-btn ${(document.documentElement.getAttribute('data-theme') || 'light') === 'light' ? 'active' : ''}" id="setLightThemeBtn">${ico('sun', 14)} Terang</button>
                <button type="button" class="seg-btn ${document.documentElement.getAttribute('data-theme') === 'dark' ? 'active' : ''}" id="setDarkThemeBtn">${ico('moon', 14)} Gelap</button>
              </div>
            </div>
            <button class="btn btn-outline" style="justify-content:flex-start;" id="openSimFromSettings">${ico('alertTriangle', 16)} Simulasi Peringatan Gempa & Mode Offline</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" id="openAdminFromSettings">${ico('mapPin', 16)} Kelola Data Titik Kumpul Jawa Tengah (${window.EvakuasiController.getSemuaTitik().length})</button>
            <button class="btn btn-outline" style="justify-content:flex-start;" id="reopenOnboardingBtn">${ico('refresh', 16)} Tampilkan Ulang Layar Konfigurasi Awal</button>
          </div>

          <div class="divider"></div>
          <div class="small">
            Status Sistem: <strong>${esc(appState.systemState)}</strong> • Integrasi BMKG: <strong>${esc(window.Models.BMKG_IntegrationService.statusIntegrasi)}</strong>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-select-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        window.ProfilController.simpanModePengguna(card.dataset.selectMode);
        applyUserModeHeader();
        showToast(`Mode pengguna diubah ke ${card.dataset.selectMode}.`, 'success');
        renderModePengaturan(root);
      });
    });

    const magSlider = document.getElementById('magSlider');
    const radSlider = document.getElementById('radSlider');
    magSlider?.addEventListener('input', () => {
      document.getElementById('magSliderVal').textContent = `M ${Number(magSlider.value).toFixed(1)}`;
    });
    radSlider?.addEventListener('input', () => {
      document.getElementById('radSliderVal').textContent = `${radSlider.value} km`;
    });

    document.getElementById('presetKotaSelect')?.addEventListener('change', (e) => {
      if (!e.target.value) return;
      const [coords, nama] = e.target.value.split('|');
      const [lat, lng] = coords.split(',').map(Number);
      window.ProfilController.setLokasiKota(nama, lat, lng);
      showToast(`Lokasi pantau diatur ke ${nama}.`, 'success');
      renderModePengaturan(root);
    });
    document.getElementById('btnGpsProfil')?.addEventListener('click', async () => {
      const res = await window.ProfilController.deteksiGPS();
      showToast(res.pesan, res.ok ? 'success' : 'warning');
      renderModePengaturan(root);
    });
    document.getElementById('btnIzinNotif')?.addEventListener('click', async () => {
      const res = await window.ProfilController.mintaIzinNotifikasi();
      showToast(res.pesan, res.granted ? 'success' : 'warning');
    });
    document.getElementById('profilForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      window.ProfilController.updateProfil({
        nama: fd.get('nama'),
        batasMagnitudo: parseFloat(fd.get('batasMagnitudo')),
        radiusKm: parseInt(fd.get('radiusKm'), 10)
      });
      showToast('Pengaturan berhasil disimpan.', 'success');
      renderModePengaturan(root);
    });
    document.getElementById('setLightThemeBtn')?.addEventListener('click', () => {
      applyTheme('light');
      renderModePengaturan(root);
    });
    document.getElementById('setDarkThemeBtn')?.addEventListener('click', () => {
      applyTheme('dark');
      renderModePengaturan(root);
    });
    document.getElementById('openSimFromSettings')?.addEventListener('click', () => openSimulatorModal());
    document.getElementById('openAdminFromSettings')?.addEventListener('click', () => openAdminTitikKumpulModal());
    document.getElementById('reopenOnboardingBtn')?.addEventListener('click', () => openOnboardingModal());
  }

  // =========================================================================
  // OVERLAY PERINGATAN DARURAT GEMPA (UC-02)
  // =========================================================================
  function triggerEmergencyAlert(skenario) {
    const user = window.ProfilController.getPengguna();
    const gempaSim = window.Models.BMKG_IntegrationService.terimaWebhookPeringatan(skenario);
    window.GempaController.tambahkanGempaSimulasi(gempaSim);

    const hasil = window.AlertController.pushPeringatanGempa(gempaSim, user, true);
    setSystemState('Emergency_Alert');
    updateBadges();

    const overlay = document.getElementById('emergencyOverlay');
    const card = document.getElementById('emergencyCardContent');
    overlay.classList.remove('hidden');

    card.innerHTML = `
      <div class="emergency-head">
        ${ico('alertTriangle', 26)}
        <div>
          <h2 style="font-size:1.12rem;line-height:1.2;">Peringatan Dini Gempa Bumi</h2>
          <div style="font-size:0.8rem;opacity:0.92;">Sumber Resmi BMKG • Masuk radius lokasi Anda</div>
        </div>
      </div>
      <div class="emergency-body">
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px;">
          <div class="mag-box high">
            <span>MAG</span>
            <strong>${gempaSim.magnitudo.toFixed(1)}</strong>
          </div>
          <div>
            <div style="font-weight:700;color:var(--danger);">${esc(gempaSim.wilayah)}</div>
            <div class="small">${esc(gempaSim.tanggal)} • ${esc(gempaSim.jam)} • Kedalaman ${gempaSim.kedalamanKm} km</div>
            <div class="small"><strong>Jarak dari lokasi Anda: ${hasil.evaluasi.jarakKm} km</strong></div>
          </div>
        </div>

        <div class="alert-hint-box">
          <div class="alert-hint-title">Tindakan Cepat (${esc(user.modePengguna)})</div>
          <div style="font-size:0.88rem;">${esc(hasil.modeHint)}</div>
          <div class="small" style="margin-top:6px;">Merunduk (Drop) • Berlindung di kolong meja (Cover) • Berpegangan (Hold On)</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <button class="btn btn-safe" id="alertGotoSafeBtn">${ico('checkCircle', 16)} Kirim "Saya Aman"</button>
          <button class="btn btn-primary" id="alertGotoMapBtn">${ico('mapPin', 16)} Titik Kumpul</button>
        </div>
        <div style="display:flex;gap:8px;justify-content:space-between;">
          <button class="btn btn-sm btn-outline" id="muteAlarmBtn">${ico('volumeX', 14)} Matikan Suara</button>
          <button class="btn btn-sm btn-outline" id="closeAlertBtn">Tutup Peringatan</button>
        </div>
      </div>
    `;

    const muteBtn = document.getElementById('muteAlarmBtn');
    muteBtn.onclick = () => {
      if (window.AlertController.sedangBerbunyi()) {
        window.AlertController.hentikanAlarm();
        muteBtn.innerHTML = `${ico('volume2', 14)} Bunyikan Alarm`;
        showToast('Suara alarm dimatikan.', 'info');
      } else {
        window.AlertController.bunyikanAlarmDarurat();
        muteBtn.innerHTML = `${ico('volumeX', 14)} Matikan Suara`;
      }
    };
    document.getElementById('closeAlertBtn').onclick = () => {
      window.AlertController.tutupAlert();
      overlay.classList.add('hidden');
      setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
      renderCurrentView();
    };
    document.getElementById('alertGotoSafeBtn').onclick = () => {
      window.AlertController.tutupAlert();
      overlay.classList.add('hidden');
      setSystemState('Safety_Confirmation');
      navigateTo('aman');
    };
    document.getElementById('alertGotoMapBtn').onclick = () => {
      window.AlertController.tutupAlert();
      overlay.classList.add('hidden');
      setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
      navigateTo('peta');
    };
  }

  // =========================================================================
  // MODALS: NOTIFIKASI, SIMULASI, ADMIN, ONBOARDING
  // =========================================================================
  function closeGeneralModal() {
    window.EdukasiController.hentikanNarasiAudio();
    document.getElementById('generalModalContent')?.classList.remove('modal-wide');
    document.getElementById('generalModal').classList.add('hidden');
  }

  function openNotifModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    const log = window.AlertController.tandaiSemuaDibaca();
    updateBadges();

    box.innerHTML = `
      <div class="card-head">
        <h2 style="font-size:1.08rem;">Riwayat Notifikasi Peringatan</h2>
        <button class="btn btn-sm btn-outline" id="closeNotifModalBtn">${ico('x', 15)} Tutup</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px;">
        ${
          log.length
            ? log
                .map(
                  (n) => `
              <div class="info-cell" style="border-left:3px solid ${n.magnitudo >= 5.5 ? 'var(--danger)' : 'var(--warn)'};">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <strong>${esc(n.judulPeringatan)}</strong>
                  <span class="small">${esc(n.waktuKirim)}</span>
                </div>
                <div class="small" style="margin-top:4px;color:var(--text);">${esc(n.pesan)}</div>
              </div>
            `
                )
                .join('')
            : '<p class="muted">Belum ada riwayat peringatan.</p>'
        }
      </div>
    `;
    document.getElementById('closeNotifModalBtn').onclick = closeGeneralModal;
  }

  function openSimulatorModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    box.innerHTML = `
      <div class="card-head">
        <div>
          <h2 style="font-size:1.1rem;">Simulasi Pengujian Sistem</h2>
          <div class="small">Untuk menguji notifikasi peringatan dini gempa dan mode luring (offline).</div>
        </div>
        <button class="btn btn-sm btn-outline" id="closeSimModalBtn">${ico('x', 15)} Tutup</button>
      </div>

      <div class="info-cell" style="margin-bottom:12px;">
        <div style="font-weight:600;margin-bottom:6px;">1. Simulasi Rilis Gempa BMKG (Peringatan Dini)</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-danger" id="simSmgBtn">${ico('alertTriangle', 14)} Gempa M 5.8 Semarang</button>
          <button class="btn btn-sm btn-danger" id="simCilacapBtn">${ico('alertTriangle', 14)} Gempa M 6.2 Cilacap</button>
          <button class="btn btn-sm btn-outline" id="simSoloBtn">Gempa M 5.2 Klaten–Solo</button>
        </div>
      </div>

      <div class="info-cell" style="margin-bottom:12px;">
        <div style="font-weight:600;margin-bottom:6px;">2. Simulasi Koneksi Terputus (Mode Offline)</div>
        <button class="btn btn-sm ${appState.simulatedOffline ? 'btn-safe' : 'btn-outline'}" id="toggleOfflineSimBtn">
          ${appState.simulatedOffline ? ico('wifi', 14) + ' Kembalikan ke Mode Online' : ico('wifiOff', 14) + ' Aktifkan Mode Offline'}
        </button>
      </div>

      <div class="info-cell">
        <div style="font-weight:600;margin-bottom:6px;">3. Pengelolaan Data Titik Kumpul (Admin/BMKG)</div>
        <button class="btn btn-sm btn-primary" id="simOpenAdminBtn">${ico('database', 14)} Kelola Titik Kumpul Jawa Tengah</button>
      </div>
    `;

    document.getElementById('closeSimModalBtn').onclick = closeGeneralModal;
    document.getElementById('simSmgBtn').onclick = () => {
      closeGeneralModal();
      triggerEmergencyAlert({
        magnitudo: 5.8,
        kedalamanKm: 12,
        lat: -7.08,
        lng: 110.42,
        wilayah: '14 km Selatan SEMARANG-JATENG',
        dirasakan: 'IV-V Semarang, IV Ungaran, IV Demak, III-IV Salatiga'
      });
    };
    document.getElementById('simCilacapBtn').onclick = () => {
      closeGeneralModal();
      triggerEmergencyAlert({
        magnitudo: 6.2,
        kedalamanKm: 22,
        lat: -7.95,
        lng: 109.12,
        wilayah: '34 km Tenggara CILACAP-JATENG',
        dirasakan: 'V Cilacap, IV Purwokerto, IV Kebumen, III Semarang'
      });
    };
    document.getElementById('simSoloBtn').onclick = () => {
      closeGeneralModal();
      triggerEmergencyAlert({
        magnitudo: 5.2,
        kedalamanKm: 10,
        lat: -7.68,
        lng: 110.65,
        wilayah: '12 km TimurLaut KLATEN-JATENG',
        dirasakan: 'IV Klaten, IV Surakarta, III-IV Boyolali, III Sukoharjo'
      });
    };
    document.getElementById('toggleOfflineSimBtn').onclick = () => {
      toggleSimulatedOffline(!appState.simulatedOffline);
      closeGeneralModal();
    };
    document.getElementById('simOpenAdminBtn').onclick = () => openAdminTitikKumpulModal();
  }

  function openAdminTitikKumpulModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    const renderAdmin = () => {
      const list = window.EvakuasiController.getSemuaTitik();
      box.innerHTML = `
        <div class="card-head">
          <div>
            <h2 style="font-size:1.08rem;">Data Titik Kumpul Aman Jawa Tengah (${list.length})</h2>
            <div class="small">Pengelolaan lokasi evakuasi terverifikasi</div>
          </div>
          <button class="btn btn-sm btn-outline" id="closeAdminBtn">${ico('x', 15)} Tutup</button>
        </div>

        <form id="adminAddTkForm" class="info-cell" style="margin-bottom:12px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-weight:600;font-size:0.88rem;">Tambah Titik Kumpul Baru</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input class="input" name="namaLokasi" placeholder="Nama Lokasi / Lapangan / SD" required />
            <input class="input" name="kabKota" placeholder="Kab/Kota (mis. Kota Semarang)" required />
          </div>
          <input class="input" name="alamat" placeholder="Alamat lengkap" required />
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;">
            <input class="input" name="latitude" type="number" step="0.0001" value="-6.9850" required />
            <input class="input" name="longitude" type="number" step="0.0001" value="110.4150" required />
            <input class="input" name="kapasitas" type="number" value="1200" required />
            <select class="select" name="kategori">
              <option>Sekolah / Kampus</option>
              <option>Alun-Alun</option>
              <option>Lapangan Terbuka</option>
              <option>Stadion / Lapangan</option>
              <option>Taman Kota</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;justify-content:space-between;">
            <button type="submit" class="btn btn-sm btn-primary">${ico('plus', 14)} Simpan Lokasi</button>
            <button type="button" class="btn btn-sm btn-outline" id="resetTkDefaultBtn">Reset Data Awal</button>
          </div>
        </form>

        <div style="max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:7px;">
          ${list
            .map(
              (t) => `
            <div class="info-cell" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div style="font-weight:600;font-size:0.88rem;">${esc(t.namaLokasi)}</div>
                <div class="small">${esc(t.kabKota)} • ${t.latitude}, ${t.longitude} • Kapasitas ${t.kapasitas.toLocaleString('id-ID')}</div>
              </div>
              <button class="icon-btn" style="width:30px;height:30px;" data-del-tk="${esc(t.idTitik)}" title="Hapus">${ico('trash', 14)}</button>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      document.getElementById('closeAdminBtn').onclick = () => {
        closeGeneralModal();
        renderCurrentView();
      };
      document.getElementById('adminAddTkForm').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        window.EvakuasiController.tambahTitikKumpul({
          namaLokasi: fd.get('namaLokasi'),
          kabKota: fd.get('kabKota'),
          alamat: fd.get('alamat'),
          latitude: fd.get('latitude'),
          longitude: fd.get('longitude'),
          kapasitas: fd.get('kapasitas'),
          kategori: fd.get('kategori')
        });
        showToast('Titik kumpul baru ditambahkan.', 'success');
        renderAdmin();
      };
      document.getElementById('resetTkDefaultBtn').onclick = () => {
        window.EvakuasiController.resetDataDefault();
        showToast('Data dikembalikan ke 52 titik awal Jawa Tengah.', 'info');
        renderAdmin();
      };
      box.querySelectorAll('[data-del-tk]').forEach((btn) => {
        btn.onclick = () => {
          window.EvakuasiController.hapusTitikKumpul(btn.dataset.delTk);
          renderAdmin();
        };
      });
    };
    renderAdmin();
  }

  function openOnboardingModal() {
    setSystemState('Init_Config');
    const modal = document.getElementById('onboardingModal');
    const box = document.getElementById('onboardingContent');
    const user = window.ProfilController.getPengguna();
    let chosenMode = user.modePengguna || 'Masyarakat Umum';
    modal.classList.remove('hidden');

    const renderInit = () => {
      box.innerHTML = `
        <div style="margin-bottom:16px;">
          <h2 style="font-size:1.2rem;">Selamat Datang di SiagaGempa Jateng</h2>
          <p class="muted" style="margin-top:4px;">Pilih mode penggunaan untuk menyesuaikan tampilan informasi dan notifikasi peringatan dini gempa.</p>
        </div>

        <div class="grid-3" style="margin-bottom:14px;">
          ${[
            { id: 'Masyarakat Umum', icon: 'user', sub: 'Info gempa, peringatan dini, peta titik kumpul & mitigasi.' },
            { id: 'Guru/Sekolah', icon: 'graduationCap', sub: 'Evakuasi siswa, materi ajar anak & kabar ke wali murid.' },
            { id: 'Orang Tua', icon: 'users', sub: 'Pantau keselamatan keluarga, edukasi anak & Saya Aman.' }
          ]
            .map(
              (m) => `
            <div class="mode-option ${chosenMode === m.id ? 'active' : ''}" data-init-mode="${m.id}" style="padding:13px;">
              <span class="icon-circle">${ico(m.icon, 18)}</span>
              <strong style="font-size:0.92rem;">${m.id}</strong>
              <span class="small">${m.sub}</span>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="info-cell" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div class="small">Aktifkan akses GPS & Notifikasi agar peringatan dini sesuai lokasi Anda.</div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-sm btn-outline" id="initGpsBtn">${ico('crosshair', 14)} Lokasi GPS</button>
            <button type="button" class="btn btn-sm btn-outline" id="initNotifBtn">${ico('bell', 14)} Notifikasi</button>
          </div>
        </div>

        <button class="btn btn-primary" style="width:100%;padding:10px;" id="finishOnboardingBtn">
          Lanjutkan sebagai ${esc(chosenMode)}
        </button>
      `;

      box.querySelectorAll('[data-init-mode]').forEach((el) => {
        el.onclick = () => {
          chosenMode = el.dataset.initMode;
          renderInit();
        };
      });
      document.getElementById('initGpsBtn').onclick = async () => {
        const res = await window.ProfilController.deteksiGPS();
        showToast(res.pesan, res.ok ? 'success' : 'warning');
      };
      document.getElementById('initNotifBtn').onclick = async () => {
        const res = await window.ProfilController.mintaIzinNotifikasi();
        showToast(res.pesan, res.granted ? 'success' : 'warning');
      };
      document.getElementById('finishOnboardingBtn').onclick = () => {
        window.ProfilController.simpanModePengguna(chosenMode);
        applyUserModeHeader();
        modal.classList.add('hidden');
        setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
        renderCurrentView();
      };
    };
    renderInit();
  }

  function toggleSimulatedOffline(offline) {
    appState.simulatedOffline = offline;
    if (offline) {
      setSystemState('Offline_Cached');
      showToast('Mode luring aktif. Panduan mitigasi & kontak darurat tetap bisa diakses.', 'warning');
    } else {
      setSystemState('Idle_Monitoring');
      const synced = window.SafetyController.sinkronkanOutbox();
      showToast(
        synced > 0
          ? `Koneksi pulih. ${synced} laporan "Saya Aman" otomatis terkirim.`
          : 'Koneksi online pulih.',
        'success'
      );
      window.GempaController.getDaftarGempaTerkini(false).then(() => renderCurrentView());
    }
    updateBadges();
    renderCurrentView();
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  async function bootstrap() {
    applyTheme(window.LocalDB.get('tema', 'light'));
    applyUserModeHeader();

    if (!window.__STREAMLIT_MODE__ && 'serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker
        .register('./sw.js?v=5')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
    if (!window.__STREAMLIT_MODE__ && 'caches' in window) {
      caches.keys().then((keys) => {
        keys.filter((k) => k !== 'siagagempa-jateng-v5').forEach((k) => caches.delete(k));
      }).catch(() => {});
    }

    document.getElementById('brandHomeBtn')?.addEventListener('click', () => navigateTo('beranda'));
    document.querySelectorAll('#desktopNav button, #mobileNav button').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.view));
    });
    document.getElementById('topbarModeChip')?.addEventListener('click', () => navigateTo('mode'));
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => toggleTheme());
    document.getElementById('openNotifBtn')?.addEventListener('click', () => openNotifModal());
    document.getElementById('openSimulatorBtn')?.addEventListener('click', () => openSimulatorModal());
    document.getElementById('restoreOnlineBtn')?.addEventListener('click', () => toggleSimulatedOffline(false));
    document.getElementById('generalModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'generalModal') closeGeneralModal();
    });

    window.addEventListener('offline', () => {
      setSystemState('Offline_Cached');
      renderCurrentView();
    });
    window.addEventListener('online', () => {
      if (!appState.simulatedOffline) {
        setSystemState('Idle_Monitoring');
        const synced = window.SafetyController.sinkronkanOutbox();
        if (synced > 0) showToast(`${synced} laporan offline berhasil dikirim.`, 'success');
        window.GempaController.getDaftarGempaTerkini(false).then(() => renderCurrentView());
      }
    });

    await window.GempaController.getDaftarGempaTerkini(isOfflineNow());

    // Dukungan parameter ?screen=... untuk tangkapan mockup per layar UI
    const screenParam = new URLSearchParams(window.location.search).get('screen');
    if (screenParam) {
      window.ProfilController.simpanModePengguna('Guru/Sekolah');
      applyUserModeHeader();
      setSystemState('Idle_Monitoring');

      if (screenParam === 'onboarding') {
        renderCurrentView();
        openOnboardingModal();
      } else if (screenParam === 'alert') {
        renderCurrentView();
        triggerEmergencyAlert({
          magnitudo: 5.8,
          kedalamanKm: 12,
          lat: -7.08,
          lng: 110.42,
          wilayah: '14 km Selatan SEMARANG-JATENG',
          dirasakan: 'IV-V Semarang, IV Ungaran, IV Demak, III-IV Salatiga'
        });
      } else if (screenParam === 'notif') {
        renderCurrentView();
        openNotifModal();
      } else if (screenParam === 'cerita') {
        navigateTo('edukasi');
        openEdukasiModal('EDU-01');
      } else if (screenParam === 'infografis1') {
        navigateTo('edukasi');
        openEdukasiModal('EDU-03');
      } else if (screenParam === 'infografis2') {
        navigateTo('edukasi');
        openEdukasiModal('EDU-04');
      } else {
        if (screenParam === 'aman' && window.SafetyController.getRiwayatLaporan().length === 0) {
          window.SafetyController.buatLaporanAman({
            catatan: 'Seluruh siswa dan guru aman di titik kumpul sekolah.',
            isSimulatedOffline: false
          });
        }
        navigateTo(screenParam);
      }
      return;
    }

    const user = window.ProfilController.getPengguna();
    if (!user.sudahOnboarding) {
      renderCurrentView();
      openOnboardingModal();
    } else {
      setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
      renderCurrentView();
    }

    // Auto-detect lokasi pengguna di latar belakang (GPS perangkat -> fallback IP)
    if (!isOfflineNow()) {
      window.ProfilController.autoDeteksiLokasiAwal().then((res) => {
        if (res && res.ok) {
          renderCurrentView();
        }
      });
    }

    appState.syncTimer = setInterval(async () => {
      if (!isOfflineNow() && appState.systemState === 'Idle_Monitoring') {
        await window.GempaController.getDaftarGempaTerkini(false);
      }
    }, 60000);
  }

  bootstrap();
})();
