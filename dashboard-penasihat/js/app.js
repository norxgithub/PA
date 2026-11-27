/* ============================================================
   app.js — Logik utama dashboard penasihat akademik
   ============================================================ */

const SESSION_KEY = 'dash_akademik_auth';
const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000;

/* ================================================================
   BOOTSTRAP — semak sesi, muat config, inisialisasi tab
   ================================================================ */
(async function bootstrap() {
  // Guard: pastikan sesi sah
  if (!isSessionValid()) {
    window.location.href = 'index.html';
    return;
  }

  // Footer tahun
  const elTahun = document.getElementById('tahun-dash');
  if (elTahun) elTahun.textContent = new Date().getFullYear();

  // Logout
  document.getElementById('logoutBtn').addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  });

  // Muatkan config
  let config = {};
  try {
    config = await fetchJSON('data/config.json');
    applyConfig(config);
  } catch (_) {
    console.warn('Gagal muatkan config.json');
  }

  // Setup navigasi tab
  setupTabs();

  // Muatkan semua seksyen data
  await Promise.allSettled([
    loadHebahan(),
    loadKursus(),
    loadJadual(config),
    loadAnugerah()
  ]);

  // Kalender PDF — setup selepas config
  setupKalender(config);
})();

/* ================================================================
   CONFIG
   ================================================================ */
function applyConfig(cfg) {
  const am = cfg.maklumat_am || {};
  const semasa = cfg.semester_semasa || '';

  const headerTitle = document.getElementById('header-title');
  const headerSubtitle = document.getElementById('header-subtitle');
  const headerSemester = document.getElementById('header-semester');

  const kelasLabel = am.kelas || am.kod_kelas || 'Kelas';
  const jabatanSingkat = am.jabatan_singkat || (am.jabatan || '').replace('Jabatan ', '');

  if (headerTitle) headerTitle.textContent = 'My Class Info Hub';
  if (headerSubtitle) headerSubtitle.textContent = `Kelas Semasa: ${kelasLabel} | PA: ${am.penasihat || ''} | ${jabatanSingkat}`;
  if (headerSemester) headerSemester.textContent = semasa ? `Sesi Semasa: ${semasa.replace(/^Semester\s*/i, '')}` : '—';

  document.title = `My Class Info Hub — ${kelasLabel}`;
}

/* ================================================================
   NAVIGASI TAB
   ================================================================ */
function setupTabs() {
  const tabs = document.querySelectorAll('.nav-tab');
  const panels = document.querySelectorAll('.tab-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      const panel = document.getElementById('tab-' + target);
      if (panel) panel.classList.add('active');
    });
  });
}

/* ================================================================
   HEBAHAN
   ================================================================ */
async function loadHebahan() {
  const grid = document.getElementById('announcement-grid');
  if (!grid) return;

  let data = [];
  try {
    data = await fetchJSON('data/announcements.json');
  } catch (_) {
    grid.innerHTML = renderEmptyState('Tiada data hebahan ditemui. Pastikan fail <code>data/announcements.json</code> wujud.');
    return;
  }

  // Tapis hanya yang aktif, susun terbaru dahulu
  const aktif = (Array.isArray(data) ? data : [])
    .filter(item => item.aktif !== false)
    .sort((a, b) => new Date(b.tarikh) - new Date(a.tarikh));

  if (aktif.length === 0) {
    grid.innerHTML = renderEmptyState('Tiada hebahan aktif pada masa ini.');
    return;
  }

  grid.innerHTML = aktif.map(item => renderAnnouncementCard(item)).join('');
}

function renderAnnouncementCard(item) {
  const kategoriMap = {
    penting: '🔴 Penting',
    mesyuarat: '🔵 Mesyuarat',
    akademik: '🟢 Akademik',
    program: '🟡 Program'
  };
  const kat = (item.kategori || 'am').toLowerCase();
  const katLabel = kategoriMap[kat] || `📌 ${ucfirst(kat)}`;
  const tarikh = formatTarikh(item.tarikh);

  return `
    <article class="announcement-card kategori-${kat}" role="article">
      <div class="card-meta">
        <span class="card-kategori">${katLabel}</span>
        <span class="card-tarikh">📅 ${tarikh}</span>
      </div>
      <h3 class="card-tajuk">${escHtml(item.tajuk || '')}</h3>
      <p class="card-kandungan">${escHtml(item.kandungan || '')}</p>
    </article>
  `;
}

/* ================================================================
   KALENDER AKADEMIK (PDF)
   ================================================================ */
function setupKalender(config) {
  // Kalender PDF disimpan di: data/pdf/kalender-akademik.pdf
  // Tukar path di sini atau dalam config.json
  const pdfPath = (config.kalender_pdf) || 'data/pdf/kalender-akademik.pdf';
  const semester = config.semester_semasa || 'Semester Semasa';

  const iframe = document.getElementById('kalender-iframe');
  const fallback = document.getElementById('kalender-fallback');
  const labelEl = document.getElementById('kalender-label');
  const dlBtn = document.getElementById('kalender-download');
  const newTabBtn = document.getElementById('kalender-newtab');
  const fbLink = document.getElementById('kalender-fallback-link');

  if (labelEl) labelEl.textContent = `Kalender Akademik — ${semester}`;
  if (dlBtn) dlBtn.href = pdfPath;
  if (newTabBtn) newTabBtn.href = pdfPath;
  if (fbLink) fbLink.href = pdfPath;

  if (iframe) {
    iframe.src = pdfPath;
    // Tunjuk fallback jika iframe gagal (cth: pelayar mobile)
    iframe.addEventListener('error', () => showPdfFallback(iframe, fallback));
    // Semak jika PDF wujud
    fetch(pdfPath, { method: 'HEAD' }).then(r => {
      if (!r.ok) showPdfFallback(iframe, fallback);
    }).catch(() => showPdfFallback(iframe, fallback));
  }
}

function showPdfFallback(iframe, fallback) {
  if (iframe) iframe.style.display = 'none';
  if (fallback) fallback.classList.add('visible');
}

/* ================================================================
   STRUKTUR KURSUS
   ================================================================ */
async function loadKursus() {
  const selectEl = document.getElementById('kursus-semester-select');
  const contentEl = document.getElementById('kursus-content');
  if (!selectEl || !contentEl) return;

  let data;
  try {
    data = await fetchJSON('data/kursus.json');
  } catch (_) {
    contentEl.innerHTML = renderEmptyState('Tiada data kursus ditemui. Pastikan fail <code>data/kursus.json</code> wujud.');
    return;
  }

  const senarai = data.senarai_semester || [];

  // Isi dropdown
  senarai.forEach((sem, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = sem.semester;
    selectEl.appendChild(opt);
  });

  // Papar semester yang dipilih
  function renderSelected() {
    const idx = selectEl.value;
    if (idx === '') {
      contentEl.innerHTML = renderEmptyState('Sila pilih semester di atas untuk melihat senarai kursus.');
      return;
    }
    const sem = senarai[parseInt(idx, 10)];
    if (!sem) return;
    contentEl.innerHTML = renderKursusTable(sem);
  }

  selectEl.addEventListener('change', renderSelected);

  // Auto render jika ada default
  if (selectEl.value !== '') renderSelected();
}

function renderKursusTable(sem) {
  const kursus = sem.kursus || [];
  const jumlah = sem.jumlah_kredit || kursus.reduce((s, k) => s + (k.kredit || 0), 0);

  // Badge colour map — matches klasifikasi field
  const badgeMap = {
    'compulsory':  'mpu',
    'core computing': 'teras',
    'discipline core': 'teras',
    'structure elective': 'elektif',
    'structure elective (pilih 1)': 'elektif',
    'project': 'projek',
    'industrial training': 'projek'
  };

  const rows = kursus.map((k, i) => {
    const klasKey = (k.klasifikasi || '').toLowerCase();
    const badgeClass = badgeMap[klasKey] || 'teras';
    const prasyarat = k.prasyarat
      ? `<code>${escHtml(k.prasyarat)}</code>`
      : `<span class="prasyarat-none">Tiada</span>`;
    const jamLabel = (k.kredit === 0 && k.jam_kuliah === 0 && k.jam_amali === 0)
      ? '—'
      : `${k.jam_kuliah ?? 0} / ${k.jam_amali ?? 0} / ${k.jam_tutorial ?? 0}`;

    return `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escHtml(k.kod || '')}</strong></td>
        <td>${escHtml(k.nama || '')}</td>
        <td style="text-align:center">${jamLabel}</td>
        <td style="text-align:center">${k.kredit || 0}</td>
        <td><span class="badge-jenis badge-${badgeClass}">${escHtml(k.klasifikasi || '')}</span></td>
        <td>${prasyarat}</td>
      </tr>
    `;
  }).join('');

  const countCore = kursus.filter(k => /core/i.test(k.klasifikasi || '')).length;
  const countElektif = kursus.filter(k => /elective/i.test(k.klasifikasi || '')).length;
  const countWajib = kursus.filter(k => /compulsory/i.test(k.klasifikasi || '')).length;

  return `
    <div class="kursus-summary">
      <div class="kursus-stat"><strong>${kursus.length}</strong> Jumlah Kursus</div>
      <div class="kursus-stat"><strong>${jumlah}</strong> Jumlah Kredit</div>
      <div class="kursus-stat"><strong>${countCore}</strong> Kursus Core</div>
      <div class="kursus-stat"><strong>${countElektif}</strong> Kursus Elective</div>
    </div>
    <div class="kursus-table-wrap">
      <table class="kursus-table" aria-label="Senarai kursus ${escHtml(sem.semester)}">
        <thead>
          <tr>
            <th>#</th>
            <th>Kod Kursus</th>
            <th>Nama Kursus</th>
            <th style="text-align:center" title="Kuliah / Amali / Tutorial">Jam (K/A/T)</th>
            <th style="text-align:center">Kredit</th>
            <th>Klasifikasi</th>
            <th>Prasyarat</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right">Jumlah Kredit:</td>
            <td style="text-align:center;color:var(--primary)">${jumlah}</td>
            <td colspan="2"></td>
          </tr>
        </tfoot>
      </table>
    </div>
    <div class="kursus-nota">
      <strong>📝 Nota:</strong>
      <span><strong>K</strong> = Kuliah &nbsp;|&nbsp; <strong>A</strong> = Amali &nbsp;|&nbsp; <strong>T</strong> = Tutorial</span>
      <span>Jam dikira dalam jam seminggu. Contoh: <code>2 / 3 / 0</code> bermaksud 2 jam Kuliah, 3 jam Amali, 0 jam Tutorial.</span>
    </div>
  `;
}

/* ================================================================
   JADUAL WAKTU
   ================================================================ */
async function loadJadual(config) {
  const selectEl = document.getElementById('jadual-semester-select');
  const contentEl = document.getElementById('jadual-content');
  if (!selectEl || !contentEl) return;

  const jadualList = (config.jadual || []);
  const semasa = config.semester_semasa || '';

  if (jadualList.length === 0) {
    contentEl.innerHTML = `
      <div class="jadual-wrap">
        <div class="jadual-placeholder">
          <div class="placeholder-icon">🖼️</div>
          <p>Tiada jadual waktu tersedia.</p>
          <small>Tambah entri <code>jadual</code> dalam fail <code>data/config.json</code></small>
        </div>
      </div>
    `;
    return;
  }

  // Isi dropdown
  jadualList.forEach((j, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = j.semester;
    if (j.semester === semasa) opt.selected = true;
    selectEl.appendChild(opt);
  });

  function renderSelected() {
    const idx = selectEl.value;
    if (idx === '') {
      contentEl.innerHTML = renderEmptyState('Sila pilih semester untuk melihat jadual waktu.');
      return;
    }
    const j = jadualList[parseInt(idx, 10)];
    if (!j) return;
    renderJadualImage(contentEl, j);
  }

  selectEl.addEventListener('change', renderSelected);
  if (selectEl.value !== '') renderSelected();

  // Setup lightbox
  setupLightbox();
}

function renderJadualImage(container, jadual) {
  container.innerHTML = `
    <div class="jadual-wrap">
      <div class="jadual-img-container">
        <img
          class="jadual-img"
          src="${escAttr(jadual.fail_imej || '')}"
          alt="Jadual waktu ${escAttr(jadual.semester || '')}"
          data-caption="${escAttr(jadual.keterangan || jadual.semester || '')}"
          onerror="this.closest('.jadual-img-container').innerHTML = renderJadualFallback('${escAttr(jadual.fail_imej || '')}')"
          loading="lazy"
        />
      </div>
      <div class="jadual-info">
        <span class="jadual-keterangan">📋 ${escHtml(jadual.keterangan || jadual.semester)}</span>
        <a href="${escAttr(jadual.fail_imej || '#')}" download class="btn-secondary" target="_blank">⬇ Muat Turun</a>
      </div>
    </div>
  `;

  // Pasang event klik gambar untuk lightbox
  const img = container.querySelector('.jadual-img');
  if (img) {
    img.addEventListener('click', () => openLightbox(img.src, img.dataset.caption || ''));
  }
}

function renderJadualFallback(src) {
  return `
    <div class="jadual-placeholder">
      <div class="placeholder-icon">🖼️</div>
      <p>Gambar jadual tidak dapat dipapar.</p>
      <small>Pastikan fail imej wujud: <code>${escHtml(src)}</code></small>
    </div>
  `;
}

/* ================================================================
   LIGHTBOX
   ================================================================ */
function setupLightbox() {
  const overlay = document.getElementById('lightbox');
  const closeBtn = document.getElementById('lightboxClose');

  if (!overlay) return;

  closeBtn.addEventListener('click', closeLightbox);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLightbox();
  });
}

function openLightbox(src, caption) {
  const overlay = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const cap = document.getElementById('lightboxCaption');
  if (!overlay || !img) return;
  img.src = src;
  img.alt = caption || 'Jadual waktu kelas';
  if (cap) cap.textContent = caption || '';
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const overlay = document.getElementById('lightbox');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

/* ================================================================
   ANUGERAH KETUA JABATAN
   ================================================================ */
async function loadAnugerah() {
  const selectEl = document.getElementById('anugerah-semester-select');
  const contentEl = document.getElementById('anugerah-content');
  if (!selectEl || !contentEl) return;

  let data;
  try {
    data = await fetchJSON('data/hpnm.json');
  } catch (_) {
    contentEl.innerHTML = renderEmptyState('Tiada data anugerah ditemui. Pastikan fail <code>data/hpnm.json</code> wujud.');
    return;
  }

  const anugerahList = data.anugerah || [];

  if (anugerahList.length === 0) {
    contentEl.innerHTML = renderEmptyState('Tiada data anugerah pada masa ini.');
    return;
  }

  // Isi dropdown pilih semester
  anugerahList.forEach((item, idx) => {
    const opt = document.createElement('option');
    opt.value = idx;
    opt.textContent = item.semester;
    selectEl.appendChild(opt);
  });

  function renderSelected() {
    const val = selectEl.value;
    if (val === '') {
      // Papar semua semester
      contentEl.innerHTML = anugerahList.map(renderAnugerahBlock).join('');
    } else {
      const item = anugerahList[parseInt(val, 10)];
      contentEl.innerHTML = item ? renderAnugerahBlock(item) : '';
    }
  }

  selectEl.addEventListener('change', renderSelected);
  renderSelected(); // Papar semua pada awal
}

function renderAnugerahBlock(item) {
  const penerima = item.penerima || [];

  if (penerima.length === 0) {
    return `
      <div class="anugerah-semester-block">
        <div class="anugerah-semester-title">🏆 ${escHtml(item.semester)}</div>
        <div class="anugerah-list">
          <div class="anugerah-empty">Tiada penerima anugerah untuk semester ini.</div>
        </div>
      </div>
    `;
  }

  const items = penerima.map((p, i) => {
    const rank = i + 1;
    const rankClass = rank <= 3 ? `rank-${rank}` : 'rank-other';
    const trophy = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🏅';

    return `
      <div class="anugerah-item">
        <div class="anugerah-rank ${rankClass}">${rank}</div>
        <div class="anugerah-info">
          <div class="anugerah-nama">${escHtml(p.nama || '')}</div>
          <div class="anugerah-matrik">No. Matrik: ${escHtml(p.no_matrik || '—')}</div>
        </div>
        <div class="anugerah-trophy">${trophy}</div>
      </div>
    `;
  }).join('');

  return `
    <div class="anugerah-semester-block">
      <div class="anugerah-semester-title">🏆 Anugerah Ketua Jabatan — ${escHtml(item.semester)}</div>
      <div class="anugerah-list">${items}</div>
    </div>
  `;
}

/* ================================================================
   SHARED HELPERS
   ================================================================ */

function isSessionValid() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    const session = JSON.parse(raw);
    return session.expires > Date.now();
  } catch (_) {
    return false;
  }
}

async function fetchJSON(url) {
  const res = await fetch(url + '?_=' + Date.now());
  if (!res.ok) throw new Error('Fetch gagal: ' + url);
  return res.json();
}

function formatTarikh(dateStr) {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ms-MY', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  } catch (_) {
    return dateStr;
  }
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

function ucfirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function renderEmptyState(msg) {
  return `<div class="empty-state"><span style="font-size:2rem">📭</span><p>${msg}</p></div>`;
}
