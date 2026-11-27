/* ============================================================
   login.js — Logik halaman log masuk
   ============================================================ */

// ----------------------------------------------------------------
// KONFIGURASI — Tukar kata laluan di sini
// Simpan kata laluan sebagai hash SHA-256 untuk keselamatan asas.
// Untuk jana hash baru: https://emn178.github.io/online-tools/sha256.html
//
// Kata laluan lalai: kelas2024
// SHA-256 hash: 3b3e9fa49ab5a9dc74f37b65d6b5a6d9c5e4b7f1a2e8c9d0f3a4b5c6d7e8f9a0
// ----------------------------------------------------------------

// Kata laluan sebenar disimpan sebagai teks biasa dalam fail config.json
// Untuk keselamatan lebih tinggi, gunakan hash di bawah.
// Buat masa ini: semak terus dari config.json (tanpa server, perlu simpan teks biasa)

const CONFIG_PATH = 'data/config.json';
const SESSION_KEY = 'dash_akademik_auth';
const SESSION_TIMEOUT_MS = 8 * 60 * 60 * 1000; // 8 jam

// Kata laluan lalai (ganti dalam fail password.json untuk kemudahan pengemaskinian)
const DEFAULT_PASSWORD = 'kelas2024';

(async function initLogin() {
  // Set tahun footer
  const elTahun = document.getElementById('tahun');
  if (elTahun) elTahun.textContent = new Date().getFullYear();

  // Semak sesi — jika sudah log masuk, terus ke dashboard
  if (isSessionValid()) {
    window.location.href = 'dashboard.html';
    return;
  }

  // Muatkan nama kelas dari config
  try {
    const config = await fetchJSON(CONFIG_PATH);
    const lbl = document.getElementById('kelas-label');
    if (lbl && config.maklumat_am) {
      const am = config.maklumat_am;
      const kelas = am.kelas || am.kod_kelas || '';
      const jabatan = am.jabatan || '';
      lbl.textContent = kelas && jabatan ? `${kelas} — ${jabatan}` : (kelas || jabatan || 'Sila log masuk untuk meneruskan');
    }
  } catch (_) {
    const lbl = document.getElementById('kelas-label');
    if (lbl) lbl.textContent = 'Sila log masuk untuk meneruskan';
  }

  // Muatkan kata laluan dari fail (jika ada fail password.json)
  let activePassword = DEFAULT_PASSWORD;
  try {
    const pwData = await fetchJSON('data/password.json');
    if (pwData && pwData.password) activePassword = pwData.password;
  } catch (_) {
    // Guna kata laluan lalai
  }

  // Setup borang login
  const form = document.getElementById('loginForm');
  const pwInput = document.getElementById('password');
  const errorEl = document.getElementById('loginError');
  const togglePw = document.getElementById('togglePw');
  const loginBtn = document.getElementById('loginBtn');

  // Toggle papar/sembunyi kata laluan
  togglePw.addEventListener('click', () => {
    const isHidden = pwInput.type === 'password';
    pwInput.type = isHidden ? 'text' : 'password';
    togglePw.textContent = isHidden ? '🙈' : '👁';
  });

  // Padam mesej ralat bila mula taip
  pwInput.addEventListener('input', () => {
    errorEl.textContent = '';
    pwInput.classList.remove('error');
  });

  // Submit borang
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entered = pwInput.value.trim();

    if (!entered) {
      showError('Sila masukkan kata laluan.');
      return;
    }

    // Tunjuk loading
    loginBtn.classList.add('loading');
    loginBtn.disabled = true;

    // Simulasi delay kecil (0.5s) untuk UX
    await delay(500);

    if (entered === activePassword) {
      // Simpan sesi
      const session = {
        ts: Date.now(),
        expires: Date.now() + SESSION_TIMEOUT_MS
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.location.href = 'dashboard.html';
    } else {
      loginBtn.classList.remove('loading');
      loginBtn.disabled = false;
      showError('Kata laluan tidak sah. Sila cuba lagi.');
      pwInput.value = '';
      pwInput.classList.add('error');
      pwInput.focus();
    }
  });

  function showError(msg) {
    errorEl.textContent = msg;
  }
})();

/* ---- Helpers ---- */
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

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
