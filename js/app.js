/**
 * SiagaGempa Jateng — Main Application Shell & Boundary UI Renderer
 * Mengimplementasikan 5 State Statechart (Bab 3.4 SKPL-SC-08):
 *   1. Init_Config
 *   2. Idle_Monitoring
 *   3. Offline_Cached
 *   4. Emergency_Alert
 *   5. Safety_Confirmation
 * Serta seluruh fungsi UC-01 s.d. UC-07 (SKPL-F001 s.d. SKPL-F007).
 */
(() => {
  window.LocalDB.initDefaults();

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

  // ---------------- Utilitas Umum ----------------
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
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 4000);
  }

  function magClass(mag) {
    if (mag >= 5.5) return 'high';
    if (mag >= 4.5) return 'med';
    return 'low';
  }

  function modeIcon(mode) {
    if (mode === 'Guru/Sekolah') return '👩‍🏫';
    if (mode === 'Orang Tua') return '👨‍👩‍👧';
    return '👤';
  }

  function isOfflineNow() {
    return appState.simulatedOffline || !navigator.onLine;
  }

  // ---------------- Statechart Transition Engine (Bab 3.4) ----------------
  function setSystemState(newState) {
    appState.systemState = newState;
    const pill = document.getElementById('systemStatePill');
    const text = document.getElementById('systemStateText');
    if (pill && text) {
      pill.className = `state-pill ${newState}`;
      const labelMap = {
        Init_Config: 'Init_Config',
        Idle_Monitoring: 'Idle_Monitoring',
        Offline_Cached: 'Offline_Cached',
        Emergency_Alert: 'Emergency_Alert',
        Safety_Confirmation: 'Safety_Confirmation'
      };
      text.textContent = labelMap[newState] || newState;
    }
    const banner = document.getElementById('offlineBanner');
    if (banner) {
      banner.classList.toggle('hidden', !isOfflineNow());
    }
  }

  function applyUserModeTheme() {
    const user = window.ProfilController.getPengguna();
    document.body.setAttribute('data-mode', user.modePengguna);
    document.getElementById('topbarModeIcon').textContent = modeIcon(user.modePengguna);
    document.getElementById('topbarModeLabel').textContent = user.modePengguna;
    updateBadges();
  }

  function updateBadges() {
    const unread = window.AlertController.getJumlahBelumDibaca();
    const badge = document.getElementById('notifBadgeCount');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'flex' : 'none';
    }
    const outbox = window.SafetyController.getJumlahOutbox();
    const outboxBadge = document.getElementById('outboxSidebarBadge');
    if (outboxBadge) {
      if (outbox > 0) {
        outboxBadge.textContent = `${outbox} Outbox`;
        outboxBadge.className = 'nav-badge danger';
      } else {
        outboxBadge.textContent = 'UC-07';
        outboxBadge.className = 'nav-badge';
      }
    }
  }

  // ---------------- Navigasi ----------------
  function navigateTo(view) {
    appState.currentView = view;
    window.EdukasiController.hentikanNarasiAudio();

    document.querySelectorAll('#desktopNav .nav-item, #mobileNav button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });

    const titles = {
      beranda: 'Beranda SiagaGempa Jateng',
      gempa: 'Informasi Gempa Bumi BMKG (UC-01)',
      peta: 'Peta Titik Kumpul Aman Jawa Tengah (UC-03)',
      mitigasi: 'Panduan Mitigasi Gempa & Nomor Darurat (UC-04)',
      edukasi: 'Materi Edukasi Ramah Anak (UC-05)',
      aman: 'Konfirmasi Keselamatan "Saya Aman" (UC-07)',
      mode: 'Mode Pengguna, Pengaturan & Admin (UC-06)'
    };
    document.getElementById('pageHeading').textContent = titles[view] || 'SiagaGempa';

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
  // VIEW 0: BERANDA (Personalisasi sesuai Mode Pengguna UC-06)
  // =========================================================================
  function renderBeranda(root) {
    const user = window.ProfilController.getPengguna();
    const { utama, sumber, latensiMs } = window.GempaController.getCachedState();
    const semuaTitik = window.EvakuasiController.getTitikKumpulTerdekat(user.latitude, user.longitude);
    const terdekat = semuaTitik[0];
    const laporanTerakhir = window.SafetyController.getRiwayatLaporan()[0];

    let heroTitle = 'Selamat Datang di SiagaGempa Jawa Tengah';
    let heroDesc =
      'Pantau informasi gempa bumi real-time dari data terbuka BMKG, temukan 50+ titik kumpul aman terverifikasi di Jawa Tengah, dan pelajari langkah mitigasi bencana.';
    let modeBannerHtml = '';

    if (user.modePengguna === 'Guru/Sekolah') {
      heroTitle = 'Mode Guru/Sekolah Aktif — Siaga Keselamatan Siswa';
      heroDesc =
        'Rantai peringatan dini BMKG aktif untuk lingkungan sekolah. Akses cepat rute evakuasi kelas, materi edukasi ramah anak untuk mengajar siswa SD/PAUD, serta kirim status "Saya Aman" ke grup orang tua.';
      modeBannerHtml = `
        <div class="card" style="margin-bottom:18px;border-left:4px solid var(--primary);background:var(--primary-soft);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <strong>👩‍🏫 Pintasan Khusus Guru/Sekolah:</strong> Siapkan simulasi kelas & koordinasi evakuasi murid.
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-primary" data-goto="edukasi">🎨 Buka Bahan Ajar Anak</button>
              <button class="btn btn-sm btn-outline" id="gotoMitigasiSekolah">🏫 Prosedur Kelas Saat Gempa</button>
              <button class="btn btn-sm btn-safe" data-goto="aman">✅ Kabari Grup Orang Tua</button>
            </div>
          </div>
        </div>`;
    } else if (user.modePengguna === 'Orang Tua') {
      heroTitle = 'Mode Orang Tua Aktif — Pantau Keselamatan Keluarga';
      heroDesc =
        'Terima peringatan dini gempa serentak bersama pihak sekolah, edukasi anak di rumah dengan cerita bergambar, dan kirim atau pantau status "Saya Aman" keluarga tanpa membebani panggilan seluler.';
      modeBannerHtml = `
        <div class="card" style="margin-bottom:18px;border-left:4px solid var(--primary);background:var(--primary-soft);">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <div>
              <strong>👨‍👩‍👧 Pintasan Khusus Orang Tua:</strong> ${window.ProfilController.getKontakDarurat().length} kontak darurat keluarga/sekolah terhubung.
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-sm btn-safe" data-goto="aman">✅ Kirim Kabar "Saya Aman"</button>
              <button class="btn btn-sm btn-primary" data-goto="edukasi">🎨 Cerita Edukasi Anak</button>
              <button class="btn btn-sm btn-outline" data-goto="peta">🗺️ Titik Kumpul Terdekat</button>
            </div>
          </div>
        </div>`;
    }

    const jarakGempa = utama
      ? window.Models.hitungJarakKm(user.latitude, user.longitude, utama.episenterLat, utama.episenterLng)
      : '-';

    root.innerHTML = `
      <section class="hero-card">
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.18);color:#fff;margin-bottom:8px;">
            ${modeIcon(user.modePengguna)} ${esc(user.modePengguna)} • 📍 ${esc(user.lokasiLabel)}
          </span>
          <h2>${esc(heroTitle)}</h2>
          <p>${esc(heroDesc)}</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-safe" data-goto="aman">✅ Kirim "Saya Aman"</button>
          <button class="btn btn-ghost-white" id="heroSimAlertBtn">🚨 Uji Alarm Gempa</button>
          <button class="btn btn-ghost-white" data-goto="peta">🗺️ Peta Evakuasi</button>
        </div>
      </section>

      ${modeBannerHtml}

      <div class="grid-4" style="margin-bottom:20px;">
        <div class="stat-tile">
          <div class="stat-label">Gempa Terkini BMKG</div>
          <div class="stat-val">${utama ? `M ${utama.magnitudo.toFixed(1)}` : 'Memuat...'}</div>
          <div class="small">${utama ? `${jarakGempa} km dari posisi Anda` : 'Menghubungi API BMKG'}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Titik Kumpul Terverifikasi</div>
          <div class="stat-val">${semuaTitik.length} Lokasi</div>
          <div class="small">Pilot Provinsi Jawa Tengah (KPI ≥ 50)</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Batas Notifikasi Aktif</div>
          <div class="stat-val">≥ M ${Number(user.batasMagnitudo).toFixed(1)}</div>
          <div class="small">Radius pantau ${user.radiusKm} km • FCM Web Push</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Status Integrasi BMKG</div>
          <div class="stat-val" style="font-size:1.1rem;padding-top:4px;">${isOfflineNow() ? 'Offline Cache' : 'Aktif'}</div>
          <div class="small">${esc(sumber)} ${latensiMs ? `(${latensiMs} ms)` : ''}</div>
        </div>
      </div>

      <div class="grid-2">
        <!-- Ringkasan Gempa Terkini -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🌋 Gempa Terkini (BMKG)</div>
            <button class="btn btn-sm btn-outline" data-goto="gempa">Lihat Detail & Riwayat →</button>
          </div>
          ${
            utama
              ? `
            <div style="display:flex;gap:14px;align-items:center;">
              <div class="mag-circle ${magClass(utama.magnitudo)}">
                <span>MAG</span>
                <strong>${utama.magnitudo.toFixed(1)}</strong>
              </div>
              <div>
                <div style="font-weight:700;font-size:1rem;">${esc(utama.wilayah)}</div>
                <div class="muted">${esc(utama.tanggal)} • ${esc(utama.jam)}</div>
                <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">
                  <span class="badge badge-neutral">Kedalaman ${utama.kedalamanKm} km</span>
                  <span class="badge badge-primary">${esc(utama.lintang)}, ${esc(utama.bujur)}</span>
                  <span class="badge badge-success">${esc(utama.potensiTsunami)}</span>
                </div>
              </div>
            </div>
            <div class="meta-box" style="margin-top:12px;">
              <div class="label">Skala Intensitas Dirasakan (MMI)</div>
              <div class="value" style="font-weight:600;font-size:0.87rem;">${esc(utama.dirasakan)}</div>
            </div>
          `
              : `<p class="muted">Memuat data gempa dari BMKG...</p>`
          }
        </div>

        <!-- Titik Kumpul Terdekat -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🗺️ Titik Kumpul Aman Terdekat</div>
            <button class="btn btn-sm btn-outline" data-goto="peta">Buka Peta GIS →</button>
          </div>
          ${
            terdekat
              ? `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <div style="font-weight:700;font-size:1rem;">${esc(terdekat.namaLokasi)}</div>
                <div class="muted">${esc(terdekat.alamat)}</div>
                <div class="small" style="margin-top:4px;">${esc(terdekat.kabKota)} • Kapasitas ±${terdekat.kapasitas.toLocaleString('id-ID')} jiwa</div>
              </div>
              <span class="badge badge-success" style="font-size:0.85rem;">${terdekat.jarakKm} km</span>
            </div>
            <div class="gempa-meta-grid">
              <div class="meta-box">
                <div class="label">Estimasi Jalan Kaki</div>
                <div class="value">± ${terdekat.estimasiJalanMenit} menit</div>
              </div>
              <div class="meta-box">
                <div class="label">Kategori Area</div>
                <div class="value">${esc(terdekat.kategori)}</div>
              </div>
            </div>
            <div class="facility-tags">
              ${terdekat.fasilitas.map((f) => `<span class="facility-tag">✓ ${esc(f)}</span>`).join('')}
            </div>
          `
              : ''
          }
        </div>
      </div>

      <!-- Akses Cepat 7 Fungsi SKPL -->
      <div class="card" style="margin-top:18px;">
        <div class="card-header">
          <div class="card-title">📌 Ringkasan Fitur & Status Terakhir</div>
          <span class="badge badge-neutral">SKPL-F001 s.d. SKPL-F007</span>
        </div>
        <div class="grid-3">
          <div class="meta-box" style="cursor:pointer" data-goto="mitigasi">
            <div class="label">UC-04 • Akses Offline Siaga</div>
            <div class="value">🛡️ Panduan Mitigasi 3 Fase</div>
            <div class="small" style="margin-top:4px;">Sebelum, Saat (Drop-Cover-Hold On), & Setelah Gempa + Nomor Darurat 112.</div>
          </div>
          <div class="meta-box" style="cursor:pointer" data-goto="edukasi">
            <div class="label">UC-05 • Ramah Anak PAUD & SD</div>
            <div class="value">🎨 5 Modul Edukasi Interaktif</div>
            <div class="small" style="margin-top:4px;">Komik Jurus Kura-Kura, Infografis Tas Siaga & MMI, serta Kuis Simulasi.</div>
          </div>
          <div class="meta-box" style="cursor:pointer" data-goto="aman">
            <div class="label">UC-07 • Laporan Keselamatan</div>
            <div class="value">✅ Status "Saya Aman"</div>
            <div class="small" style="margin-top:4px;">${
              laporanTerakhir
                ? `Terakhir: ${esc(laporanTerakhir.waktuLapor)} (${laporanTerakhir.terkirim ? 'Terkirim' : 'Antre Outbox'})`
                : 'Belum ada laporan keselamatan dikirim.'
            }</div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => navigateTo(el.dataset.goto));
    });
    const sekolahBtn = document.getElementById('gotoMitigasiSekolah');
    if (sekolahBtn) {
      sekolahBtn.addEventListener('click', () => {
        appState.mitigasiFilter = { fase: 'Saat', lokasi: 'Sekolah' };
        navigateTo('mitigasi');
      });
    }
    document.getElementById('heroSimAlertBtn')?.addEventListener('click', () => openSimulatorModal());
  }

  // =========================================================================
  // VIEW 1: UC-01 MELIHAT INFORMASI GEMPA (UI_InformasiGempa)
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
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <div class="card-title">📡 Sumber Data Terbuka Resmi BMKG</div>
            <div class="small">Sumber aktif: <strong>${esc(sumber)}</strong> • Latensi: ${latensiMs} ms • Sinkron terakhir: ${esc(window.Models.BMKG_IntegrationService.lastSync || '-')}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" id="refreshBmkgBtn">🔄 Tarik Data Terbaru BMKG</button>
            <button class="btn btn-sm btn-outline" id="simGempaFromInfoBtn">🚨 Simulasi Rilis Gempa Baru</button>
          </div>
        </div>

        ${
          selected
            ? `
          <div class="grid-2" style="align-items:start;">
            <div>
              <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px;">
                <div class="mag-circle ${magClass(selected.magnitudo)}">
                  <span>MAG</span>
                  <strong>${selected.magnitudo.toFixed(1)}</strong>
                </div>
                <div>
                  <span class="badge badge-primary" style="margin-bottom:4px;">Detail Kejadian Terpilih</span>
                  <h3 style="font-size:1.1rem;line-height:1.3;">${esc(selected.wilayah)}</h3>
                  <div class="muted">${esc(selected.tanggal)} • ${esc(selected.jam)}</div>
                </div>
              </div>

              <div class="gempa-meta-grid">
                <div class="meta-box">
                  <div class="label">Kedalaman (Hiposenter)</div>
                  <div class="value">${selected.kedalamanKm} km</div>
                </div>
                <div class="meta-box">
                  <div class="label">Koordinat Episenter</div>
                  <div class="value">${esc(selected.lintang)}, ${esc(selected.bujur)}</div>
                </div>
                <div class="meta-box">
                  <div class="label">Jarak dari Posisi Anda</div>
                  <div class="value">${jarakKeUser} km</div>
                </div>
                <div class="meta-box">
                  <div class="label">Status Potensi Tsunami</div>
                  <div class="value" style="color:var(--success);">${esc(selected.potensiTsunami)}</div>
                </div>
              </div>

              <div class="meta-box" style="margin-top:10px;">
                <div class="label">Wilayah Dirasakan (Skala Intensitas MMI)</div>
                <div class="value" style="font-weight:600;">${esc(selected.dirasakan)}</div>
              </div>

              <div class="small" style="margin-top:10px;">
                Catatan Batasan SKPL 2.4: Sistem tidak memprediksi gempa dan tidak mencakup peringatan tsunami (fokus peringatan & mitigasi gempa bumi).
              </div>
            </div>

            <div>
              <div class="small" style="margin-bottom:6px;font-weight:600;">Peta Titik Episenter Gempa & Posisi Anda (Leaflet / OpenStreetMap)</div>
              <div id="gempaMap" class="map-box"></div>
            </div>
          </div>
        `
            : `<p class="muted">Belum ada data gempa termuat.</p>`
        }
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">📜 Daftar Riwayat Gempa Terkini (${riwayat.length} Kejadian)</div>
          <span class="small">Klik salah satu kejadian untuk menampilkan detail & peta episenter</span>
        </div>
        <div class="gempa-list">
          ${riwayat
            .map((g) => {
              const dist = window.Models.hitungJarakKm(user.latitude, user.longitude, g.episenterLat, g.episenterLng);
              const isSel = selected && g.idGempa === selected.idGempa;
              return `
                <div class="gempa-row ${isSel ? 'selected' : ''}" data-gempa-id="${esc(g.idGempa)}">
                  <div class="mag-pill ${magClass(g.magnitudo)}">M ${g.magnitudo.toFixed(1)}</div>
                  <div style="flex:1;min-width:0;">
                    <div style="font-weight:700;">${esc(g.wilayah)}</div>
                    <div class="small">${esc(g.tanggal)} • ${esc(g.jam)} • Kedalaman ${g.kedalamanKm} km • ${esc(g.lintang)}, ${esc(g.bujur)}</div>
                    <div class="small" style="color:var(--text-muted);margin-top:2px;">MMI: ${esc(g.dirasakan)}</div>
                  </div>
                  <div style="text-align:right;flex-shrink:0;">
                    <span class="badge badge-neutral">${dist} km</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    document.getElementById('refreshBmkgBtn')?.addEventListener('click', async () => {
      showToast('Menghubungi API Data Terbuka BMKG...', 'info');
      await window.GempaController.getDaftarGempaTerkini(isOfflineNow());
      showToast('Data gempa BMKG berhasil diperbarui & disimpan ke cache lokal.', 'success');
      renderInfoGempa(root);
    });

    document.getElementById('simGempaFromInfoBtn')?.addEventListener('click', () => openSimulatorModal());

    root.querySelectorAll('.gempa-row').forEach((row) => {
      row.addEventListener('click', () => {
        appState.selectedGempaId = row.dataset.gempaId;
        renderInfoGempa(root);
      });
    });

    if (selected) {
      initGempaLeafletMap(selected, user);
    }
  }

  function initGempaLeafletMap(gempa, user) {
    const mapEl = document.getElementById('gempaMap');
    if (!mapEl) return;
    if (typeof L === 'undefined') {
      mapEl.innerHTML = `<div class="map-fallback"><strong>Peta Luring</strong><p>Episenter: ${esc(gempa.lintang)}, ${esc(gempa.bujur)}<br/>Posisi Anda: ${user.latitude}, ${user.longitude}</p></div>`;
      return;
    }

    const map = L.map(mapEl, { zoomControl: true }).setView([gempa.episenterLat, gempa.episenterLng], 7);
    appState.leafletGempaMap = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    // Radius getaran estimasi visual
    const radiusMeter = Math.max(25000, gempa.magnitudo * 18000);
    L.circle([gempa.episenterLat, gempa.episenterLng], {
      color: '#dc2626',
      fillColor: '#ef4444',
      fillOpacity: 0.22,
      radius: radiusMeter
    }).addTo(map);

    const epiMarker = L.circleMarker([gempa.episenterLat, gempa.episenterLng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: '#dc2626',
      fillOpacity: 1
    })
      .addTo(map)
      .bindPopup(`<strong>Episenter M ${gempa.magnitudo.toFixed(1)}</strong><br/>${esc(gempa.wilayah)}<br/>Kedalaman: ${gempa.kedalamanKm} km`)
      .openPopup();

    const userMarker = L.circleMarker([user.latitude, user.longitude], {
      radius: 8,
      color: '#ffffff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1
    })
      .addTo(map)
      .bindPopup(`<strong>Posisi Anda</strong><br/>${esc(user.lokasiLabel)}`);

    // Garis jarak dari episenter ke pengguna
    L.polyline(
      [
        [gempa.episenterLat, gempa.episenterLng],
        [user.latitude, user.longitude]
      ],
      { color: '#475569', dashArray: '6, 6', weight: 2 }
    ).addTo(map);

    const group = L.featureGroup([epiMarker, userMarker]);
    map.fitBounds(group.getBounds().pad(0.35));
  }

  // =========================================================================
  // VIEW 2: UC-03 MELIHAT PETA TITIK KUMPUL AMAN (UI_PetaEvakuasi)
  // =========================================================================
  function renderPetaEvakuasi(root) {
    const user = window.ProfilController.getPengguna();
    const kabList = window.EvakuasiController.getDaftarKabKota();
    const hasil = window.EvakuasiController.getTitikKumpulTerdekat(user.latitude, user.longitude, appState.petaFilter);
    const totalSemua = window.EvakuasiController.getSemuaTitik().length;

    const selected = (appState.selectedTitikId && hasil.find((t) => t.idTitik === appState.selectedTitikId)) || hasil[0] || null;
    if (selected) appState.selectedTitikId = selected.idTitik;

    root.innerHTML = `
      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <div class="card-title">🗺️ Peta GIS Titik Kumpul Aman — Wilayah Pilot Provinsi Jawa Tengah</div>
            <div class="small">Menampilkan <strong>${hasil.length}</strong> dari <strong>${totalSemua}</strong> titik kumpul terverifikasi • Posisi Anda: ${esc(user.lokasiLabel)}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-primary" id="btnDeteksiGpsPeta">📍 Gunakan GPS Saya</button>
            <button class="btn btn-sm btn-outline" id="btnAdminTitikKumpul">🏛️ Kelola Data (Admin/BMKG)</button>
          </div>
        </div>

        <div class="filter-bar">
          <input type="text" class="input" id="searchTitikInput" placeholder="Cari nama lokasi / alamat / kota..." value="${esc(appState.petaFilter.kataKunci)}" style="flex:1;min-width:200px;" />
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
            <div id="evakuasiMap" class="map-box tall"></div>
            ${
              selected
                ? `
              <div class="meta-box" style="margin-top:12px;border-left:4px solid var(--success);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div>
                    <div class="label">Rute Evakuasi Terpilih (${esc(selected.idTitik)})</div>
                    <div class="value">${esc(selected.namaLokasi)} — ${esc(selected.kabKota)}</div>
                    <div class="small">${esc(selected.alamat)}</div>
                  </div>
                  <span class="badge badge-success">${selected.jarakKm} km • ±${selected.estimasiJalanMenit} mnt jalan kaki</span>
                </div>
                <div class="facility-tags">
                  <span class="facility-tag">👥 Kapasitas: ${selected.kapasitas.toLocaleString('id-ID')} jiwa</span>
                  ${selected.fasilitas.map((f) => `<span class="facility-tag">✓ ${esc(f)}</span>`).join('')}
                </div>
              </div>
            `
                : ''
            }
          </div>

          <div>
            <div class="small" style="margin-bottom:8px;font-weight:600;">Daftar Titik Kumpul Terdekat (Diurutkan dari Posisi Anda)</div>
            <div class="tk-list">
              ${
                hasil.length
                  ? hasil
                      .map((tk) => {
                        const isAct = selected && tk.idTitik === selected.idTitik;
                        return `
                          <div class="tk-item ${isAct ? 'active' : ''}" data-tk-id="${esc(tk.idTitik)}">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                              <div>
                                <div style="font-weight:700;font-size:0.95rem;">${esc(tk.namaLokasi)}</div>
                                <div class="small">${esc(tk.kabKota)} • ${esc(tk.kategori)}</div>
                              </div>
                              <span class="badge ${tk.jarakKm <= 5 ? 'badge-success' : 'badge-primary'}">${tk.jarakKm} km</span>
                            </div>
                            <div class="small" style="margin-top:4px;color:var(--text-muted);">${esc(tk.alamat)}</div>
                            <div style="display:flex;justify-content:space-between;margin-top:7px;font-size:0.78rem;color:var(--text-light);">
                              <span>🚶 ±${tk.estimasiJalanMenit} mnt • 🚗 ±${tk.estimasiKendaraanMenit} mnt</span>
                              <span>👥 ${tk.kapasitas.toLocaleString('id-ID')} jiwa</span>
                            </div>
                          </div>
                        `;
                      })
                      .join('')
                  : `<p class="muted">Tidak ada titik kumpul yang cocok dengan filter pencarian.</p>`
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
      showToast('Mengambil koordinat GPS perangkat...', 'info');
      const res = await window.ProfilController.deteksiGPS();
      showToast(res.pesan, res.ok ? 'success' : 'warning');
      renderPetaEvakuasi(root);
    });

    document.getElementById('btnAdminTitikKumpul')?.addEventListener('click', () => openAdminTitikKumpulModal());

    root.querySelectorAll('.tk-item').forEach((el) => {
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
      mapEl.innerHTML = `<div class="map-fallback"><strong>Peta GIS Luring</strong><p>Titik terdekat: ${selected ? esc(selected.namaLokasi) + ' (' + selected.jarakKm + ' km)' : '-'}</p></div>`;
      return;
    }

    const center = selected ? [selected.latitude, selected.longitude] : [user.latitude, user.longitude];
    const map = L.map(mapEl).setView(center, 11);
    appState.leafletEvakMap = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    // Marker Posisi Pengguna
    const userMarker = L.circleMarker([user.latitude, user.longitude], {
      radius: 9,
      color: '#ffffff',
      weight: 3,
      fillColor: '#2563eb',
      fillOpacity: 1
    })
      .addTo(map)
      .bindPopup(`<strong>📍 Posisi Anda</strong><br/>${esc(user.lokasiLabel)}`);

    // Marker Semua Titik Kumpul Terfilter
    daftarTitik.forEach((tk) => {
      const isSelected = selected && tk.idTitik === selected.idTitik;
      const m = L.circleMarker([tk.latitude, tk.longitude], {
        radius: isSelected ? 10 : 7,
        color: '#ffffff',
        weight: 2.5,
        fillColor: isSelected ? '#059669' : '#10b981',
        fillOpacity: 0.95
      }).addTo(map);

      m.bindPopup(
        `<strong>🟢 ${esc(tk.namaLokasi)}</strong><br/>${esc(tk.kabKota)}<br/>Jarak: <strong>${tk.jarakKm} km</strong> (±${tk.estimasiJalanMenit} mnt jalan kaki)<br/>Kapasitas: ${tk.kapasitas.toLocaleString('id-ID')} jiwa`
      );

      m.on('click', () => {
        if (appState.selectedTitikId !== tk.idTitik) {
          appState.selectedTitikId = tk.idTitik;
          renderPetaEvakuasi(document.getElementById('appView'));
        }
      });

      if (isSelected) {
        m.openPopup();
      }
    });

    // Jalur rute evakuasi visual menuju titik terpilih
    if (selected) {
      const midLat = (user.latitude + selected.latitude) / 2 + 0.002;
      const midLng = (user.longitude + selected.longitude) / 2 - 0.002;
      const routeLine = L.polyline(
        [
          [user.latitude, user.longitude],
          [midLat, midLng],
          [selected.latitude, selected.longitude]
        ],
        { color: '#059669', weight: 4, dashArray: '8, 6' }
      ).addTo(map);
      map.fitBounds(routeLine.getBounds().pad(0.35));
    } else {
      map.setView([user.latitude, user.longitude], 9);
      userMarker.openPopup();
    }
  }

  // =========================================================================
  // VIEW 3: UC-04 MELIHAT PANDUAN MITIGASI GEMPA (UI_PanduanMitigasi)
  // =========================================================================
  function renderMitigasi(root) {
    const { fase, lokasi } = appState.mitigasiFilter;
    const panduanList = window.MitigasiController.getDetailPanduan(fase, lokasi);
    const checklistState = window.MitigasiController.getChecklistState();
    const nomorDarurat = window.MitigasiController.getNomorDarurat();

    root.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <div class="card-title">🛡️ Panduan Prosedur Keselamatan & Mitigasi Gempa</div>
            <div class="small">Tersimpan di cache lokal Service Worker — tetap dapat dibaca penuh saat <strong>Mode Offline (SKPL-N10)</strong>.</div>
          </div>
          <span class="badge badge-success">✓ Tersedia Offline</span>
        </div>

        <div class="filter-bar" style="justify-content:space-between;">
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Fase Waktu Gempa:</div>
            <div class="tab-pills" id="fasePills">
              ${['Semua', 'Sebelum', 'Saat', 'Setelah']
                .map(
                  (f) =>
                    `<button class="pill-btn ${fase === f ? 'active' : ''}" data-fase="${f}">${f === 'Semua' ? 'Semua Fase' : f + ' Gempa'}</button>`
                )
                .join('')}
            </div>
          </div>
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Situasi Lokasi:</div>
            <div class="tab-pills" id="lokasiPills">
              ${['Semua', 'Rumah', 'Sekolah', 'Tempat Umum']
                .map((l) => `<button class="pill-btn ${lokasi === l ? 'active' : ''}" data-lokasi="${l}">${l}</button>`)
                .join('')}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:20px;">
        ${panduanList
          .map((p) => {
            const faseBadge =
              p.fase === 'Sebelum' ? 'badge-primary' : p.fase === 'Saat' ? 'badge-danger' : 'badge-success';
            return `
              <article class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                  <div style="display:flex;gap:10px;align-items:center;">
                    <span style="font-size:1.75rem;">${p.icon}</span>
                    <div>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                        <span class="badge ${faseBadge}">${esc(p.fase)} Gempa</span>
                        <span class="badge badge-neutral">📍 ${esc(p.kategoriLokasi)}</span>
                      </div>
                      <h3 style="font-size:1rem;">${esc(p.judul)}</h3>
                    </div>
                  </div>
                </div>
                <p class="muted" style="margin-bottom:10px;">${esc(p.ringkasan)}</p>
                <ol class="mitigasi-steps">
                  ${p.kontenLangkah
                    .map(
                      (step, idx) => `
                    <li>
                      <span class="step-num">${idx + 1}</span>
                      <span>${esc(step)}</span>
                    </li>
                  `
                    )
                    .join('')}
                </ol>
                <div class="checklist-box">
                  <div class="small" style="font-weight:700;margin-bottom:6px;color:var(--text);">Daftar Periksa Kesiapsiagaan:</div>
                  ${p.checklist
                    .map((item, idx) => {
                      const key = `${p.idPanduan}_${idx}`;
                      const checked = !!checklistState[key];
                      return `
                        <label class="check-row">
                          <input type="checkbox" data-mit-id="${esc(p.idPanduan)}" data-mit-idx="${idx}" ${checked ? 'checked' : ''} />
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

      <!-- Nomor Darurat Resmi -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">📞 Nomor Darurat Resmi (Tersedia Offline)</div>
          <span class="badge badge-danger">Layanan 24 Jam</span>
        </div>
        <div class="grid-3">
          ${nomorDarurat
            .map(
              (n) => `
            <div class="meta-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <div style="font-weight:700;font-size:0.9rem;">${esc(n.nama)}</div>
                <div class="small">${esc(n.keterangan)}</div>
              </div>
              <a href="tel:${esc(n.nomor.replace(/[^0-9+]/g, ''))}" class="btn btn-sm btn-danger" style="text-decoration:none;white-space:nowrap;">${esc(n.nomor)}</a>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `;

    root.querySelectorAll('#fasePills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        appState.mitigasiFilter.fase = btn.dataset.fase;
        renderMitigasi(root);
      });
    });

    root.querySelectorAll('#lokasiPills .pill-btn').forEach((btn) => {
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
  // VIEW 4: UC-05 MELIHAT MATERI EDUKASI RAMAH ANAK (UI_EdukasiAnak)
  // =========================================================================
  function renderEdukasi(root) {
    const user = window.ProfilController.getPengguna();
    const { usia, media } = appState.edukasiFilter;
    const modulList = window.EdukasiController.getDaftarModulAnak(usia, media);
    const skorTerakhir = window.EdukasiController.getSkorKuis();

    const roleNotice =
      user.modePengguna === 'Masyarakat Umum'
        ? `
        <div class="card" style="margin-bottom:16px;background:var(--warning-soft);border-color:#fde68a;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <strong>ℹ️ Info Peran SKPL (UC-05):</strong> Fitur Materi Edukasi Ramah Anak dirancang utama untuk aktor <strong>Guru/Sekolah</strong> dan <strong>Orang Tua</strong>. Anda tetap dapat melihat pratinjau atau langsung beralih mode:
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-sm btn-primary" id="switchGuruFromEdu">👩‍🏫 Aktifkan Mode Guru</button>
              <button class="btn btn-sm btn-safe" id="switchOrtuFromEdu">👨‍👩‍👧 Aktifkan Mode Orang Tua</button>
            </div>
          </div>
        </div>`
        : '';

    root.innerHTML = `
      ${roleNotice}

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <div class="card-title">🎨 Materi Edukasi Kebencanaan Ramah Anak</div>
            <div class="small">Bahan ajar visual interaktif dengan bahasa sederhana & narasi audio (Bahasa Indonesia) untuk PAUD/TK dan SD.</div>
          </div>
          ${
            skorTerakhir
              ? `<span class="badge badge-success">⭐ Skor Kuis Terakhir: ${skorTerakhir.skor}/${skorTerakhir.total} (${skorTerakhir.persen}%)</span>`
              : `<span class="badge badge-primary">Mendukung Narasi Suara</span>`
          }
        </div>

        <div class="filter-bar" style="justify-content:space-between;">
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Kelompok Usia:</div>
            <div class="tab-pills" id="usiaPills">
              ${['Semua', 'PAUD/TK', 'SD']
                .map((u) => `<button class="pill-btn ${usia === u ? 'active' : ''}" data-usia="${u}">${u}</button>`)
                .join('')}
            </div>
          </div>
          <div>
            <div class="small" style="margin-bottom:5px;font-weight:600;">Format Media:</div>
            <div class="tab-pills" id="mediaPills">
              ${['Semua', 'Komik/Cerita', 'Infografis', 'Kuis Simulasi']
                .map((m) => `<button class="pill-btn ${media === m ? 'active' : ''}" data-media="${m}">${m}</button>`)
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
            <div class="edu-banner" style="background:${m.warnaTema};">
              <span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">${esc(m.jenjangUsia)} • ${esc(m.tipeMedia)}</span>
              <span style="font-size:0.8rem;font-weight:700;">⏱️ ${esc(m.durasi)}</span>
            </div>
            <div class="edu-body">
              <h3 style="font-size:1.02rem;line-height:1.35;">${esc(m.judulModul)}</h3>
              <p class="muted" style="flex:1;">${esc(m.deskripsi)}</p>
              <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn btn-primary btn-sm" style="flex:1;" data-open-modul="${esc(m.idMateri)}">
                  ${m.tipeMedia === 'Kuis Simulasi' ? '🎮 Mulai Kuis' : '📖 Buka Materi'}
                </button>
                <button class="btn btn-outline btn-sm" data-offline-modul="${esc(m.idMateri)}" title="Simpan untuk akses offline">
                  ${m.tersimpanOffline ? '✓ Offline' : '⬇️ Simpan'}
                </button>
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    `;

    document.getElementById('switchGuruFromEdu')?.addEventListener('click', () => {
      window.ProfilController.simpanModePengguna('Guru/Sekolah');
      applyUserModeTheme();
      showToast('Berhasil beralih ke Mode Guru/Sekolah.', 'success');
      renderEdukasi(root);
    });
    document.getElementById('switchOrtuFromEdu')?.addEventListener('click', () => {
      window.ProfilController.simpanModePengguna('Orang Tua');
      applyUserModeTheme();
      showToast('Berhasil beralih ke Mode Orang Tua.', 'success');
      renderEdukasi(root);
    });

    root.querySelectorAll('#usiaPills .pill-btn').forEach((b) => {
      b.addEventListener('click', () => {
        appState.edukasiFilter.usia = b.dataset.usia;
        renderEdukasi(root);
      });
    });
    root.querySelectorAll('#mediaPills .pill-btn').forEach((b) => {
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
        showToast(saved ? 'Modul disimpan untuk akses offline!' : 'Modul dihapus dari penyimpanan offline.', 'info');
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
        box.innerHTML = `
          <div class="card-header">
            <div>
              <span class="badge badge-primary">${esc(modul.jenjangUsia)} • ${esc(modul.tipeMedia)}</span>
              <h2 style="font-size:1.15rem;margin-top:4px;">${esc(modul.judulModul)}</h2>
            </div>
            <button class="btn btn-sm btn-outline" id="closeEduModalBtn">✕ Tutup</button>
          </div>
          <div class="story-svg">${s.svg}</div>
          <h3 style="margin-bottom:6px;">${esc(s.judul)}</h3>
          <p style="font-size:0.98rem;margin-bottom:12px;">${esc(s.narasi)}</p>
          <div class="meta-box" style="background:var(--success-soft);border-color:#a7f3d0;margin-bottom:16px;">
            <div class="label" style="color:var(--success);font-weight:700;">💡 Pesan Keselamatan Anak</div>
            <div class="value" style="color:#065f46;">${esc(s.pesanKunci)}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-sm btn-outline" id="speakSlideBtn">🔊 Bacakan Narasi</button>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="btn btn-sm btn-outline" id="prevSlideBtn" ${idx === 0 ? 'disabled' : ''}>← Sebelumnya</button>
              <span class="small"><strong>${idx + 1}</strong> / ${modul.slides.length}</span>
              <button class="btn btn-sm btn-primary" id="nextSlideBtn">${idx === modul.slides.length - 1 ? 'Selesai ✓' : 'Lanjut →'}</button>
            </div>
          </div>
        `;
        document.getElementById('closeEduModalBtn').onclick = closeGeneralModal;
        document.getElementById('speakSlideBtn').onclick = () => {
          const ok = window.EdukasiController.bacaNarasiAudio(`${s.judul}. ${s.narasi} ${s.pesanKunci}`);
          if (!ok) showToast('Browser tidak mendukung narasi suara otomatis.', 'warning');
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
            showToast('Hebat! Modul cerita ramah anak telah selesai dibaca.', 'success');
            closeGeneralModal();
          }
        };
      };
      renderSlide();
      return;
    }

    if (modul.infografis) {
      box.innerHTML = `
        <div class="card-header">
          <div>
            <span class="badge badge-primary">${esc(modul.jenjangUsia)} • Infografis</span>
            <h2 style="font-size:1.15rem;margin-top:4px;">${esc(modul.judulModul)}</h2>
          </div>
          <button class="btn btn-sm btn-outline" id="closeEduModalBtn">✕ Tutup</button>
        </div>
        <p class="muted" style="margin-bottom:14px;">${esc(modul.deskripsi)}</p>
        <div class="grid-2">
          ${modul.infografis
            .map(
              (item) => `
            <div class="meta-box" style="display:flex;gap:12px;align-items:flex-start;">
              <span style="font-size:1.8rem;">${item.ikon}</span>
              <div>
                <div style="font-weight:700;">${esc(item.judul)}</div>
                <div class="small" style="margin-top:3px;color:var(--text-muted);">${esc(item.detail)}</div>
              </div>
            </div>
          `
            )
            .join('')}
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
          const stars = hasil.persen >= 80 ? '⭐⭐⭐' : hasil.persen >= 60 ? '⭐⭐' : '⭐';
          box.innerHTML = `
            <div style="text-align:center;padding:18px 8px;">
              <div style="font-size:3rem;">${stars}</div>
              <h2 style="margin:8px 0;">Selamat! Kuis Simulasi Selesai</h2>
              <p class="muted">Kamu menjawab benar <strong>${hasil.skor} dari ${hasil.total}</strong> pertanyaan (${hasil.persen}%).</p>
              <div class="meta-box" style="margin:16px auto;max-width:420px;background:var(--success-soft);border-color:#a7f3d0;">
                <strong>🏅 Lencana Pahlawan Siaga Gempa</strong>
                <div class="small">Kamu sudah paham cara melindungi diri dan menuju titik kumpul aman!</div>
              </div>
              <div style="display:flex;gap:10px;justify-content:center;">
                <button class="btn btn-primary" id="retryQuizBtn">🔄 Main Lagi</button>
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
          <div class="card-header">
            <div>
              <span class="badge badge-primary">Pertanyaan ${qIdx + 1} dari ${modul.kuis.length}</span>
              <h2 style="font-size:1.1rem;margin-top:4px;">${esc(modul.judulModul)}</h2>
            </div>
            <button class="btn btn-sm btn-outline" id="closeEduModalBtn">✕ Tutup</button>
          </div>
          <p style="font-size:1.02rem;font-weight:700;margin-bottom:14px;">${esc(q.pertanyaan)}</p>
          <div id="quizOptions">
            ${q.opsi
              .map(
                (opt, i) => `
              <button class="quiz-option" data-opt-idx="${i}">
                ${String.fromCharCode(65 + i)}. ${esc(opt)}
              </button>
            `
              )
              .join('')}
          </div>
          <div id="quizFeedback" style="margin-top:10px;"></div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px;">
            <button class="btn btn-primary" id="nextQuizBtn" style="display:none;">
              ${qIdx === modul.kuis.length - 1 ? 'Lihat Hasil 🏆' : 'Pertanyaan Berikutnya →'}
            </button>
          </div>
        `;
        document.getElementById('closeEduModalBtn').onclick = closeGeneralModal;

        box.querySelectorAll('.quiz-option').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (answered) return;
            answered = true;
            const chosen = Number(btn.dataset.optIdx);
            const benar = chosen === q.jawabanBenar;
            if (benar) skor += 1;

            box.querySelectorAll('.quiz-option').forEach((b) => {
              b.disabled = true;
              const idxOpt = Number(b.dataset.optIdx);
              if (idxOpt === q.jawabanBenar) b.classList.add('correct');
              else if (idxOpt === chosen && !benar) b.classList.add('wrong');
            });

            document.getElementById('quizFeedback').innerHTML = `
              <div class="meta-box" style="background:${benar ? 'var(--success-soft)' : 'var(--warning-soft)'};">
                <strong>${benar ? '✅ Jawaban Benar!' : '💡 Hampir Tepat!'}</strong>
                <div class="small" style="margin-top:3px;color:var(--text);">${esc(q.penjelasan)}</div>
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
  // VIEW 5: UC-07 MENGIRIM KONFIRMASI KESELAMATAN ('SAYA AMAN')
  // =========================================================================
  function renderSayaAman(root) {
    const user = window.ProfilController.getPengguna();
    const kontak = window.ProfilController.getKontakDarurat();
    const riwayat = window.SafetyController.getRiwayatLaporan();
    const outboxCount = window.SafetyController.getJumlahOutbox();

    const presetCatatan =
      user.modePengguna === 'Guru/Sekolah'
        ? [
            'Seluruh murid kelas aman & lengkap di titik kumpul sekolah.',
            'Evakuasi kelas selesai, sedang menunggu penjemputan wali murid.',
            'Guru & siswa aman di Lapangan Sekolah, tidak ada korban luka.'
          ]
        : [
            'Saya dan keluarga dalam kondisi aman setelah gempa.',
            'Sudah keluar rumah menuju titik kumpul aman terdekat.',
            'Kondisi aman, jaringan seluler padat, komunikasi via aplikasi ini.'
          ];

    root.innerHTML = `
      <section class="safe-hero">
        <span class="badge" style="background:rgba(255,255,255,0.2);color:#fff;">
          ${modeIcon(user.modePengguna)} ${esc(user.modePengguna)} • 📍 ${user.latitude}, ${user.longitude}
        </span>
        <h2 style="margin-top:8px;">Konfirmasi Keselamatan Instan ("Saya Aman")</h2>
        <p style="opacity:0.92;max-width:600px;margin:6px auto 0;font-size:0.92rem;">
          Kirim status keselamatan beserta koordinat GPS & waktu pelaporan ke kontak darurat, keluarga, atau pihak sekolah tanpa membebani jaringan panggilan seluler.
        </p>
        <button class="big-safe-btn" id="quickSendSafeBtn">✅ TEKAN: SAYA AMAN SEKARANG</button>
      </section>

      <div class="grid-2">
        <!-- Formulir Konfirmasi -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📝 Detail Pesan & Penerima Darurat</div>
            <button class="btn btn-sm btn-outline" id="btnRefreshGpsAman">📍 Perbarui GPS</button>
          </div>

          <div class="meta-box" style="margin-bottom:12px;">
            <div class="label">Koordinat GPS & Identitas Pelapor</div>
            <div class="value">${esc(user.nama)} (${esc(user.modePengguna)})</div>
            <div class="small">Lat: ${user.latitude}, Lng: ${user.longitude} • ${esc(user.lokasiLabel)}</div>
          </div>

          <label class="small" style="font-weight:700;display:block;">Catatan Kondisi Singkat (Opsional):</label>
          <div class="quick-note-chips">
            ${presetCatatan.map((c) => `<button type="button" class="chip-btn" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          <textarea id="catatanAmanInput" class="textarea" placeholder="Tulis kondisi singkat Anda atau lokasi titik kumpul..."></textarea>

          <div style="margin-top:14px;">
            <div class="small" style="font-weight:700;margin-bottom:6px;">Pilih Kontak Darurat Penerima (${kontak.length} tersimpan):</div>
            <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
              ${kontak
                .map(
                  (k) => `
                <label class="meta-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;">
                  <div style="display:flex;align-items:center;gap:9px;">
                    <input type="checkbox" class="penerima-cb" value="${esc(k.id)}" checked />
                    <div>
                      <div style="font-weight:700;font-size:0.88rem;">${esc(k.nama)}</div>
                      <div class="small">${esc(k.hubungan)} • ${esc(k.telepon)}</div>
                    </div>
                  </div>
                  <button type="button" class="btn btn-sm btn-outline" data-del-kontak="${esc(k.id)}" title="Hapus kontak">🗑️</button>
                </label>
              `
                )
                .join('')}
            </div>

            <button class="btn btn-safe" style="width:100%;" id="submitFormSafeBtn">
              📤 Kirim Konfirmasi Keselamatan ("Saya Aman")
            </button>
          </div>

          <!-- Tambah Kontak Darurat -->
          <details style="margin-top:16px;border-top:1px solid var(--border);padding-top:12px;">
            <summary style="cursor:pointer;font-weight:700;font-size:0.9rem;color:var(--primary);">+ Tambah Kontak Darurat Baru</summary>
            <form id="addKontakForm" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
              <input class="input" name="nama" placeholder="Nama kontak (mis. Ayah / Wali Kelas 5B)" required />
              <div style="display:flex;gap:8px;">
                <input class="input" name="hubungan" placeholder="Hubungan (Keluarga/Sekolah)" style="flex:1;" required />
                <input class="input" name="telepon" placeholder="No. HP / WA" style="flex:1;" required />
              </div>
              <button class="btn btn-sm btn-primary" type="submit">Simpan Kontak Darurat</button>
            </form>
          </details>
        </div>

        <!-- Riwayat Laporan & Outbox Offline -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">📋 Riwayat Konfirmasi Keselamatan</div>
            ${
              outboxCount > 0
                ? `<button class="btn btn-sm btn-warning" id="syncOutboxBtn">🔄 Sinkronkan ${outboxCount} Outbox</button>`
                : `<span class="badge badge-success">Semua Tersinkron</span>`
            }
          </div>

          ${
            riwayat.length
              ? `
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${riwayat
                .map(
                  (l) => `
                <div class="meta-box" style="border-left:4px solid ${l.terkirim ? 'var(--success)' : 'var(--warning)'};">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <strong>✅ ${esc(l.status)} — ${esc(l.namaPengguna)}</strong>
                    <span class="badge ${l.terkirim ? 'badge-success' : 'badge-warning'}">
                      ${l.terkirim ? 'Terkirim' : 'Antre Outbox Offline'}
                    </span>
                  </div>
                  <div style="font-size:0.88rem;margin:6px 0;">"${esc(l.catatan)}"</div>
                  <div class="small">🕒 ${esc(l.waktuLapor)} ${l.waktuSinkron ? `(Disinkron ${esc(l.waktuSinkron)})` : ''}</div>
                  <div class="small">📍 GPS: ${l.lokasiLat}, ${l.lokasiLng} • Mode: ${esc(l.modePengguna)}</div>
                  <div class="small">👥 Penerima: ${esc(l.penerima.join(', ') || '-')}</div>
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<p class="muted">Belum ada riwayat konfirmasi keselamatan. Tekan tombol "Saya Aman" untuk mencoba pengiriman instan atau simulasi Outbox Offline.</p>`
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
      // Kembali ke Idle_Monitoring atau Offline_Cached sesuai Statechart Bab 3.4
      setTimeout(() => {
        setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
      }, 2200);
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
      showToast('Kontak darurat baru berhasil disimpan.', 'success');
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
        showToast('Masih dalam Mode Offline. Pulihkan koneksi terlebih dahulu untuk sinkronisasi.', 'warning');
        return;
      }
      const n = window.SafetyController.sinkronkanOutbox();
      showToast(`${n} laporan keselamatan dari Outbox berhasil dikirim ke kontak darurat!`, 'success');
      updateBadges();
      renderSayaAman(root);
    });
  }

  // =========================================================================
  // VIEW 6: UC-06 MEMILIH MODE PENGGUNA & PENGATURAN (UI_ModePengguna)
  // =========================================================================
  function renderModePengaturan(root) {
    const user = window.ProfilController.getPengguna();
    const modes = [
      {
        id: 'Masyarakat Umum',
        icon: '👤',
        kode: 'ACT-01',
        ringkas: 'Pemantauan gempa terkini BMKG, notifikasi peringatan dini berbasis lokasi, peta titik kumpul aman Jawa Tengah, & panduan mitigasi.'
      },
      {
        id: 'Guru/Sekolah',
        icon: '👩‍🏫',
        kode: 'ACT-02',
        ringkas: 'Semua hak Masyarakat Umum + dasbor kesiapsiagaan sekolah, bahan ajar Edukasi Ramah Anak (PAUD/SD), dan kirim kabar keselamatan kelas ke wali murid.'
      },
      {
        id: 'Orang Tua',
        icon: '👨‍👩‍👧',
        kode: 'ACT-03',
        ringkas: 'Semua hak Masyarakat Umum + pintasan kabar keluarga "Saya Aman", pengelolaan kontak darurat keluarga/sekolah, serta cerita edukasi anak di rumah.'
      }
    ];

    root.innerHTML = `
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <div>
            <div class="card-title">🎭 Pilih Mode Pengguna (UC-06 / SKPL-F006)</div>
            <div class="small">Menyesuaikan tampilan beranda, pintasan fitur prioritas, tema warna, serta pesan peringatan dini sesuai peran Anda.</div>
          </div>
          <span class="badge badge-primary">Aktif: ${esc(user.modePengguna)}</span>
        </div>

        <div class="grid-3">
          ${modes
            .map(
              (m) => `
            <div class="mode-card ${user.modePengguna === m.id ? 'active' : ''}" data-select-mode="${esc(m.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="mode-icon-lg">${m.icon}</span>
                <span class="badge ${user.modePengguna === m.id ? 'badge-primary' : 'badge-neutral'}">${m.kode}</span>
              </div>
              <h3 style="font-size:1.05rem;">${esc(m.id)}</h3>
              <p class="muted" style="font-size:0.85rem;">${esc(m.ringkas)}</p>
              <div style="margin-top:auto;padding-top:8px;">
                <span class="btn btn-sm ${user.modePengguna === m.id ? 'btn-primary' : 'btn-outline'}" style="width:100%;">
                  ${user.modePengguna === m.id ? '✓ Mode Sedang Aktif' : 'Pilih Mode Ini'}
                </span>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="grid-2">
        <!-- Profil & Preferensi Notifikasi -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🔔 Pengaturan Lokasi & Batas Notifikasi (FCM)</div>
          </div>

          <form id="profilForm" style="display:flex;flex-direction:column;gap:12px;">
            <div>
              <label class="small" style="font-weight:700;display:block;margin-bottom:4px;">Nama Pengguna / Instansi:</label>
              <input class="input" style="width:100%;" name="nama" value="${esc(user.nama)}" required />
            </div>

            <div>
              <label class="small" style="font-weight:700;display:block;margin-bottom:4px;">Lokasi Pantau Wilayah Jawa Tengah:</label>
              <div style="display:flex;gap:8px;">
                <select class="select" id="presetKotaSelect" style="flex:1;">
                  <option value="">-- Pilih Kota/Kabupaten Jawa Tengah --</option>
                  ${window.ProfilController.KOTA_PRESET_JATENG.map(
                    (k) => `<option value="${k.lat},${k.lng}|${esc(k.nama)}">${esc(k.nama)}</option>`
                  ).join('')}
                </select>
                <button type="button" class="btn btn-sm btn-outline" id="btnGpsProfil">📍 GPS</button>
              </div>
              <div class="small" style="margin-top:4px;">Aktif: <strong>${esc(user.lokasiLabel)}</strong> (${user.latitude}, ${user.longitude})</div>
            </div>

            <div>
              <label class="small" style="font-weight:700;display:flex;justify-content:space-between;">
                <span>Batas Minimum Magnitudo Peringatan:</span>
                <strong id="magSliderVal">M ${Number(user.batasMagnitudo).toFixed(1)}</strong>
              </label>
              <input type="range" name="batasMagnitudo" min="3.0" max="7.0" step="0.1" value="${user.batasMagnitudo}" style="width:100%;" id="magSlider" />
            </div>

            <div>
              <label class="small" style="font-weight:700;display:flex;justify-content:space-between;">
                <span>Radius Dampak Peringatan Dini:</span>
                <strong id="radSliderVal">${user.radiusKm} km</strong>
              </label>
              <input type="range" name="radiusKm" min="50" max="500" step="25" value="${user.radiusKm}" style="width:100%;" id="radSlider" />
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary">💾 Simpan Pengaturan</button>
              <button type="button" class="btn btn-outline" id="btnIzinNotif">🔔 Aktifkan Izin Web Push</button>
            </div>
          </form>
        </div>

        <!-- Panel Admin & Status Teknis SKPL -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">🏛️ Panel Admin Data Titik Kumpul & Status Sistem</div>
            <span class="badge badge-neutral">ACT-04 / Admin</span>
          </div>
          <p class="muted" style="margin-bottom:12px;">
            Sesuai Tabel 2 SKPL, pihak pengelola/BMKG dapat menambah, memverifikasi, atau menghapus data titik kumpul aman wilayah pilot Jawa Tengah serta memantau integrasi API BMKG.
          </p>
          <div class="gempa-meta-grid" style="margin-bottom:14px;">
            <div class="meta-box">
              <div class="label">Token FCM Perangkat</div>
              <div class="value" style="font-size:0.78rem;word-break:break-all;">${esc(user.fcmToken)}</div>
            </div>
            <div class="meta-box">
              <div class="label">Status Service Worker</div>
              <div class="value">${'serviceWorker' in navigator ? 'Didukung (PWA Ready)' : 'Mode Standar'}</div>
            </div>
            <div class="meta-box">
              <div class="label">Data Titik Kumpul Jateng</div>
              <div class="value">${window.EvakuasiController.getSemuaTitik().length} Terverifikasi</div>
            </div>
            <div class="meta-box">
              <div class="label">Status Integrasi BMKG</div>
              <div class="value" style="font-size:0.84rem;">${esc(window.Models.BMKG_IntegrationService.statusIntegrasi)}</div>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="openAdminFromSettings">🗺️ Kelola 50+ Titik Kumpul Jateng</button>
            <button class="btn btn-outline btn-sm" id="reopenOnboardingBtn">🚀 Ulangi Layar Init_Config</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-select-mode]').forEach((card) => {
      card.addEventListener('click', () => {
        const modeBaru = card.dataset.selectMode;
        window.ProfilController.simpanModePengguna(modeBaru);
        applyUserModeTheme();
        showToast(`Mode Pengguna diperbarui menjadi "${modeBaru}". Beranda telah dipersonalisasi!`, 'success');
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
      showToast('Profil dan preferensi notifikasi berhasil disimpan.', 'success');
      renderModePengaturan(root);
    });

    document.getElementById('openAdminFromSettings')?.addEventListener('click', () => openAdminTitikKumpulModal());
    document.getElementById('reopenOnboardingBtn')?.addEventListener('click', () => openOnboardingModal());
  }

  // =========================================================================
  // OVERLAY PERINGATAN DARURAT AKTIF (UC-02 — State: Emergency_Alert)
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
      <div class="emergency-header">
        <div class="emergency-siren">🚨</div>
        <h2 style="font-size:1.35rem;margin-top:4px;">PERINGATAN DINI GEMPA BUMI (BMKG)</h2>
        <div style="font-size:0.88rem;opacity:0.95;">State: <strong>Emergency_Alert</strong> • Diterima dalam &lt; 1 detik (KPI ≤ 60 dtk)</div>
      </div>
      <div class="emergency-body">
        <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px;">
          <div class="mag-circle high">
            <span>MAG</span>
            <strong>${gempaSim.magnitudo.toFixed(1)}</strong>
          </div>
          <div>
            <div style="font-weight:800;font-size:1.08rem;color:var(--danger);">${esc(gempaSim.wilayah)}</div>
            <div class="small">${esc(gempaSim.tanggal)} • ${esc(gempaSim.jam)} • Kedalaman ${gempaSim.kedalamanKm} km</div>
            <div class="small"><strong>Jarak dari Anda: ${hasil.evaluasi.jarakKm} km</strong> (${hasil.evaluasi.dalamRadius ? 'MASUK RADIUS DAMPAK' : 'Simulasi Paksa'})</div>
          </div>
        </div>

        <div class="meta-box" style="background:var(--danger-soft);border-color:#fecaca;margin-bottom:14px;">
          <div style="font-weight:800;color:#991b1b;margin-bottom:4px;">⚡ Instruksi Tindakan Cepat (${esc(user.modePengguna)}):</div>
          <div style="font-size:0.9rem;color:#7f1d1d;">${esc(hasil.modeHint)}</div>
          <div class="small" style="margin-top:6px;color:#991b1b;">1. MERUNDUK (Drop) • 2. BERLINDUNG di bawah meja (Cover) • 3. BERPEGANGAN (Hold On)</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
          <button class="btn btn-safe" id="alertGotoSafeBtn">✅ Kirim "Saya Aman"</button>
          <button class="btn btn-primary" id="alertGotoMapBtn">🗺️ Peta Titik Kumpul</button>
        </div>
        <div style="display:flex;gap:8px;justify-content:space-between;">
          <button class="btn btn-sm btn-outline" id="muteAlarmBtn">🔇 Matikan Suara Alarm</button>
          <button class="btn btn-sm btn-outline" id="closeAlertBtn">Tutup Peringatan (Situasi Kondusif)</button>
        </div>
      </div>
    `;

    document.getElementById('muteAlarmBtn').onclick = () => {
      window.AlertController.hentikanAlarm();
      showToast('Suara alarm dimatikan.', 'info');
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
  // MODAL: RIWAYAT NOTIFIKASI, SIMULATOR DEMO, ADMIN BMKG, & ONBOARDING
  // =========================================================================
  function closeGeneralModal() {
    window.EdukasiController.hentikanNarasiAudio();
    document.getElementById('generalModal').classList.add('hidden');
  }

  function openNotifModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    const log = window.AlertController.tandaiSemuaDibaca();
    updateBadges();

    box.innerHTML = `
      <div class="card-header">
        <div>
          <h2 style="font-size:1.15rem;">🔔 Riwayat Notifikasi Peringatan (UC-02)</h2>
          <div class="small">Entitas LogNotifikasiPengguna • Total ${log.length} catatan</div>
        </div>
        <button class="btn btn-sm btn-outline" id="closeNotifModalBtn">✕ Tutup</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${
          log.length
            ? log
                .map(
                  (n) => `
              <div class="meta-box" style="border-left:4px solid ${n.magnitudo >= 5.5 ? 'var(--danger)' : 'var(--warning)'};">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <strong>${esc(n.judulPeringatan)}</strong>
                  <span class="small">${esc(n.waktuKirim)}</span>
                </div>
                <div style="font-size:0.87rem;margin-top:4px;">${esc(n.pesan)}</div>
              </div>
            `
                )
                .join('')
            : '<p class="muted">Belum ada notifikasi peringatan gempa.</p>'
        }
      </div>
    `;
    document.getElementById('closeNotifModalBtn').onclick = closeGeneralModal;
  }

  function openSimulatorModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    const user = window.ProfilController.getPengguna();
    box.innerHTML = `
      <div class="card-header">
        <div>
          <span class="badge badge-warning">Khusus Presentasi & Pengujian UAT</span>
          <h2 style="font-size:1.2rem;margin-top:4px;">🧪 Panel Simulasi Demo SKPL-SC-08</h2>
        </div>
        <button class="btn btn-sm btn-outline" id="closeSimModalBtn">✕ Tutup</button>
      </div>

      <div class="meta-box" style="margin-bottom:14px;">
        <div class="label">1. Simulasi Webhook Peringatan Dini Gempa BMKG (UC-02 → Emergency_Alert)</div>
        <div class="small" style="margin:4px 0 10px;">Memicu alarm audio-visual, pop-up darurat, perhitungan radius GPS, dan pencatatan ke riwayat gempa.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-danger" id="simSmgBtn">🚨 Gempa M 5.8 Semarang (14 km)</button>
          <button class="btn btn-sm btn-danger" id="simCilacapBtn">🚨 Gempa M 6.2 Selatan Cilacap</button>
          <button class="btn btn-sm btn-warning" id="simSoloBtn">⚠️ Gempa M 5.2 Klaten–Surakarta</button>
        </div>
      </div>

      <div class="meta-box" style="margin-bottom:14px;">
        <div class="label">2. Simulasi Koneksi Terputus (State: Offline_Cached & Outbox Offline)</div>
        <div class="small" style="margin:4px 0 10px;">Uji kebutuhan <strong>SKPL-N10</strong>: panduan mitigasi & kontak darurat tetap bisa diakses, dan laporan "Saya Aman" masuk Outbox lalu otomatis tersinkron saat kembali online.</div>
        <button class="btn btn-sm ${appState.simulatedOffline ? 'btn-safe' : 'btn-warning'}" id="toggleOfflineSimBtn">
          ${appState.simulatedOffline ? '📶 Kembalikan ke Mode Online (Idle_Monitoring)' : '📴 Aktifkan Simulasi Mode Offline (Offline_Cached)'}
        </button>
      </div>

      <div class="meta-box" style="margin-bottom:14px;">
        <div class="label">3. Ganti Peran Cepat (Multi-Mode UC-06)</div>
        <div class="small" style="margin:4px 0 10px;">Mode aktif saat ini: <strong>${esc(user.modePengguna)}</strong></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-outline" data-quick-mode="Masyarakat Umum">👤 Masyarakat Umum</button>
          <button class="btn btn-sm btn-outline" data-quick-mode="Guru/Sekolah">👩‍🏫 Guru/Sekolah</button>
          <button class="btn btn-sm btn-outline" data-quick-mode="Orang Tua">👨‍👩‍👧 Orang Tua</button>
        </div>
      </div>

      <div class="meta-box">
        <div class="label">4. Akses Cepat Panel Admin Data Titik Kumpul (BMKG)</div>
        <div style="margin-top:8px;">
          <button class="btn btn-sm btn-primary" id="simOpenAdminBtn">🏛️ Buka Manajemen 50+ Titik Kumpul Jateng</button>
        </div>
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
        dirasakan: 'IV-V Semarang, IV Ungaran, IV Demak, III-IV Salatiga, III Kendal'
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
        dirasakan: 'V Cilacap, IV Purwokerto, IV Kebumen, III-IV Magelang, III Semarang'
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
        dirasakan: 'IV Klaten, IV Surakarta, III-IV Boyolali, III Sukoharjo, II-III Semarang'
      });
    };

    document.getElementById('toggleOfflineSimBtn').onclick = () => {
      toggleSimulatedOffline(!appState.simulatedOffline);
      closeGeneralModal();
    };

    box.querySelectorAll('[data-quick-mode]').forEach((b) => {
      b.onclick = () => {
        window.ProfilController.simpanModePengguna(b.dataset.quickMode);
        applyUserModeTheme();
        showToast(`Beralih ke Mode ${b.dataset.quickMode}.`, 'success');
        closeGeneralModal();
        renderCurrentView();
      };
    });

    document.getElementById('simOpenAdminBtn').onclick = () => openAdminTitikKumpulModal();
  }

  function openAdminTitikKumpulModal() {
    const modal = document.getElementById('generalModal');
    const box = document.getElementById('generalModalContent');
    modal.classList.remove('hidden');

    const renderAdmin = () => {
      const list = window.EvakuasiController.getSemuaTitik();
      box.innerHTML = `
        <div class="card-header">
          <div>
            <span class="badge badge-primary">Admin / BMKG (Tabel 2 SKPL)</span>
            <h2 style="font-size:1.15rem;margin-top:4px;">🏛️ Pengelolaan Titik Kumpul Aman Jawa Tengah (${list.length})</h2>
          </div>
          <button class="btn btn-sm btn-outline" id="closeAdminBtn">✕ Tutup</button>
        </div>

        <form id="adminAddTkForm" class="meta-box" style="margin-bottom:14px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-weight:700;font-size:0.9rem;">+ Tambah Titik Kumpul Terverifikasi Baru</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <input class="input" name="namaLokasi" placeholder="Nama Lokasi / Lapangan / SD" required />
            <input class="input" name="kabKota" placeholder="Kab/Kota (mis. Kota Semarang)" required />
          </div>
          <input class="input" name="alamat" placeholder="Alamat lengkap lokasi" required />
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px;">
            <input class="input" name="latitude" type="number" step="0.0001" placeholder="Lat (-6.98)" value="-6.9850" required />
            <input class="input" name="longitude" type="number" step="0.0001" placeholder="Lng (110.41)" value="110.4150" required />
            <input class="input" name="kapasitas" type="number" placeholder="Kapasitas" value="1200" required />
            <select class="select" name="kategori">
              <option>Sekolah / Kampus</option>
              <option>Alun-Alun</option>
              <option>Lapangan Terbuka</option>
              <option>Stadion / Lapangan</option>
              <option>Taman Kota</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;justify-content:space-between;">
            <button type="submit" class="btn btn-sm btn-primary">✓ Verifikasi & Simpan Lokasi</button>
            <button type="button" class="btn btn-sm btn-outline" id="resetTkDefaultBtn">Reset ke 52 Data Bawaan</button>
          </div>
        </form>

        <div style="max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;">
          ${list
            .map(
              (t) => `
            <div class="meta-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <div style="font-weight:700;font-size:0.88rem;">${esc(t.namaLokasi)} <span class="badge badge-neutral">${esc(t.idTitik)}</span></div>
                <div class="small">${esc(t.kabKota)} • ${t.latitude}, ${t.longitude} • Kapasitas ${t.kapasitas.toLocaleString('id-ID')}</div>
              </div>
              <button class="btn btn-sm btn-outline" data-del-tk="${esc(t.idTitik)}">🗑️</button>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      document.getElementById('closeAdminBtn').onclick = () => {
        closeGeneralModal();
        if (appState.currentView === 'peta' || appState.currentView === 'beranda' || appState.currentView === 'mode') {
          renderCurrentView();
        }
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
        showToast('Titik kumpul aman baru berhasil ditambahkan & diverifikasi!', 'success');
        renderAdmin();
      };

      document.getElementById('resetTkDefaultBtn').onclick = () => {
        window.EvakuasiController.resetDataDefault();
        showToast('Data titik kumpul dikembalikan ke 52 titik bawaan Jawa Tengah.', 'info');
        renderAdmin();
      };

      box.querySelectorAll('[data-del-tk]').forEach((btn) => {
        btn.onclick = () => {
          window.EvakuasiController.hapusTitikKumpul(btn.dataset.delTk);
          showToast('Data titik kumpul dihapus.', 'info');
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
        <div style="text-align:center;margin-bottom:16px;">
          <img src="./assets/icon.svg" alt="SiagaGempa" style="width:56px;height:56px;border-radius:14px;margin-bottom:8px;" />
          <div><span class="badge badge-primary">State 1: Init_Config (Inisialisasi & Konfigurasi)</span></div>
          <h2 style="margin-top:6px;">Selamat Datang di SiagaGempa Jateng</h2>
          <p class="muted">Aplikasi PWA Sistem Informasi & Peringatan Dini Gempa berbasis data terbuka BMKG. Pilih peran Anda untuk mempersonalisasi layanan.</p>
        </div>

        <div class="grid-3" style="margin-bottom:16px;">
          ${[
            { id: 'Masyarakat Umum', icon: '👤', sub: 'Info gempa, peringatan dini, peta titik kumpul & mitigasi.' },
            { id: 'Guru/Sekolah', icon: '👩‍🏫', sub: 'Evakuasi siswa SD, materi ajar anak & kabar ke wali murid.' },
            { id: 'Orang Tua', icon: '👨‍👩‍👧', sub: 'Pantau keselamatan keluarga, cerita anak & tombol Saya Aman.' }
          ]
            .map(
              (m) => `
            <div class="mode-card ${chosenMode === m.id ? 'active' : ''}" data-init-mode="${m.id}" style="padding:14px;">
              <div style="font-size:1.7rem;">${m.icon}</div>
              <div style="font-weight:700;font-size:0.95rem;">${m.id}</div>
              <div class="small">${m.sub}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="meta-box" style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:700;font-size:0.88rem;">Izin Lokasi GPS & Web Push Notification</div>
            <div class="small">Diperlukan untuk menghitung radius dampak gempa dan rute titik kumpul terdekat.</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-sm btn-outline" id="initGpsBtn">📍 Aktifkan GPS</button>
            <button type="button" class="btn btn-sm btn-outline" id="initNotifBtn">🔔 Izin Notifikasi</button>
          </div>
        </div>

        <button class="btn btn-primary" style="width:100%;padding:12px;" id="finishOnboardingBtn">
          Mulai Pantau Gempa (${esc(chosenMode)}) →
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
        applyUserModeTheme();
        modal.classList.add('hidden');
        setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
        showToast(`Konfigurasi selesai! Sistem memasuki status Idle_Monitoring (${chosenMode}).`, 'success');
        renderCurrentView();
      };
    };
    renderInit();
  }

  function toggleSimulatedOffline(offline) {
    appState.simulatedOffline = offline;
    if (offline) {
      setSystemState('Offline_Cached');
      showToast('Mode Luring (Offline_Cached) aktif. Panduan mitigasi & kontak darurat tetap bisa diakses.', 'warning');
    } else {
      setSystemState('Idle_Monitoring');
      const synced = window.SafetyController.sinkronkanOutbox();
      if (synced > 0) {
        showToast(`Koneksi pulih! ${synced} laporan "Saya Aman" dari Outbox otomatis terkirim.`, 'success');
      } else {
        showToast('Koneksi online pulih. Sistem kembali ke status Idle_Monitoring.', 'success');
      }
      window.GempaController.getDaftarGempaTerkini(false).then(() => renderCurrentView());
    }
    updateBadges();
    renderCurrentView();
  }

  // =========================================================================
  // INISIALISASI APLIKASI & EVENT GLOBAL
  // =========================================================================
  async function bootstrap() {
    applyUserModeTheme();

    // Daftarkan Service Worker PWA (jika dijalankan melalui http/https)
    if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Navigasi desktop & mobile
    document.querySelectorAll('#desktopNav .nav-item, #mobileNav button').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.view));
    });

    document.getElementById('topbarModeChip')?.addEventListener('click', () => navigateTo('mode'));
    document.getElementById('openNotifBtn')?.addEventListener('click', () => openNotifModal());
    document.getElementById('openSimulatorBtn')?.addEventListener('click', () => openSimulatorModal());
    document.getElementById('openSimulatorBtnTop')?.addEventListener('click', () => openSimulatorModal());
    document.getElementById('restoreOnlineBtn')?.addEventListener('click', () => toggleSimulatedOffline(false));

    // Tutup modal saat klik backdrop
    document.getElementById('generalModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'generalModal') closeGeneralModal();
    });

    // Event online/offline asli browser
    window.addEventListener('offline', () => {
      setSystemState('Offline_Cached');
      showToast('Koneksi internet perangkat terputus. Beralih ke Mode Luring (Offline_Cached).', 'warning');
      renderCurrentView();
    });
    window.addEventListener('online', () => {
      if (!appState.simulatedOffline) {
        setSystemState('Idle_Monitoring');
        const synced = window.SafetyController.sinkronkanOutbox();
        showToast(
          synced > 0
            ? `Jaringan pulih! ${synced} laporan Outbox berhasil dikirim.`
            : 'Jaringan internet pulih. Sinkronisasi BMKG aktif kembali.',
          'success'
        );
        updateBadges();
        window.GempaController.getDaftarGempaTerkini(false).then(() => renderCurrentView());
      }
    });

    // Muat data gempa awal dari BMKG / cache lokal
    await window.GempaController.getDaftarGempaTerkini(isOfflineNow());

    const user = window.ProfilController.getPengguna();
    if (!user.sudahOnboarding) {
      renderCurrentView();
      openOnboardingModal();
    } else {
      setSystemState(isOfflineNow() ? 'Offline_Cached' : 'Idle_Monitoring');
      renderCurrentView();
    }

    // Polling berkala setiap 60 detik (memenuhi KPI notifikasi ≤ 60 detik)
    appState.syncTimer = setInterval(async () => {
      if (!isOfflineNow() && appState.systemState === 'Idle_Monitoring') {
        await window.GempaController.getDaftarGempaTerkini(false);
      }
    }, 60000);
  }

  bootstrap();
})();
