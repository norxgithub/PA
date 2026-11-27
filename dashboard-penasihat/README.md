# 📖 README — Dashboard Penasihat Akademik

## Cara Guna

### 1. Buka Dashboard
- Buka fail `index.html` dalam pelayar web
- **Atau** host di GitHub Pages / Netlify (lihat bahagian Hosting di bawah)

### 2. Log Masuk
- Kata laluan lalai: **`kelas2024`**
- Tukar kata laluan dalam fail: `data/password.json`

---

## Struktur Folder

```
dashboard-penasihat/
├── index.html              ← Halaman log masuk
├── dashboard.html          ← Dashboard utama
├── css/
│   └── style.css           ← Semua styling
├── js/
│   ├── login.js            ← Logik log masuk
│   └── app.js              ← Logik dashboard
└── data/
    ├── config.json         ← Konfigurasi utama (nama kelas, penasihat, dll.)
    ├── password.json       ← Kata laluan log masuk
    ├── announcements.json  ← Data hebahan
    ├── hpnm.json           ← Data Anugerah Ketua Jabatan
    ├── kursus.json         ← Struktur kursus setiap semester
    ├── pdf/
    │   └── kalender-akademik.pdf   ← Letak PDF kalender di sini
    └── images/
        └── jadual-sem1-2024.jpg    ← Letak imej jadual di sini
```

---

## Cara Kemaskini Data

### 📅 Kalender Akademik (PDF)
1. Salin fail PDF kalender baru ke folder `data/pdf/`
2. Namakan fail sebagai `kalender-akademik.pdf` (atau sebarang nama)
3. Jika nama berbeza, kemaskini `config.json`:
   ```json
   { "kalender_pdf": "data/pdf/kalender-sem1-2025.pdf" }
   ```

### 🖼️ Jadual Waktu (Gambar JPEG/PNG)
1. Salin gambar jadual ke folder `data/images/`
2. Kemaskini `data/config.json`, tambah entri dalam array `jadual`:
   ```json
   {
     "semester": "Semester 1 2025/2026",
     "fail_imej": "data/images/jadual-sem1-2025.jpg",
     "keterangan": "Jadual waktu kelas Semester 1 2025/2026"
   }
   ```

### 📚 Struktur Kursus
Kemaskini fail `data/kursus.json`. Tambah semester baru dalam array `senarai_semester`:
```json
{
  "semester": "Semester 1",
  "tahun": "2025/2026",
  "kursus": [
    { "kod": "BIS4101", "nama": "Nama Kursus", "kredit": 3, "jenis": "Teras", "prasyarat": null }
  ],
  "jumlah_kredit": 15
}
```

**Jenis kursus yang sah:** `Teras`, `Elektif`, `MPU`, `Projek`, `Wajib`

### 🏆 Anugerah Ketua Jabatan
Kemaskini fail `data/hpnm.json`. Tambah semester baru dalam array `anugerah`:
```json
{
  "semester": "Semester 1 2025/2026",
  "penerima": [
    { "no_matrik": "2022001", "nama": "Nama Penuh Pelajar", "hpnm": 3.95 }
  ]
}
```
> ⚠️ Hanya nama dan nombor matrik yang akan dipapar. HPNM **tidak** dipaparkan kepada pelajar.

### 📢 Hebahan
Kemaskini fail `data/announcements.json`. Tambah entri baru:
```json
{
  "id": 5,
  "tarikh": "2025-01-15",
  "tajuk": "Tajuk Hebahan",
  "kandungan": "Isi kandungan hebahan...",
  "kategori": "penting",
  "aktif": true
}
```

**Kategori yang sah:** `penting`, `mesyuarat`, `akademik`, `program`

Untuk **sembunyikan** hebahan lama, tukar `"aktif": false` (tidak perlu padam).

---

## Kemaskini Konfigurasi Utama (config.json)

```json
{
  "semester_semasa": "Semester 1 2024/2025",
  "kalender_pdf": "data/pdf/kalender-akademik.pdf",
  "jadual": [ ... ],
  "maklumat_am": {
    "kelas": "BIS Tahun 3",
    "kod_kelas": "BIS3A",
    "penasihat": "Nama Penasihat Akademik",
    "jabatan": "Nama Jabatan",
    "fakulti": "Nama Fakulti"
  }
}
```

---

## Tukar Kata Laluan

Edit fail `data/password.json`:
```json
{ "password": "kataLaluanBaru123" }
```

---

## Hosting (Percuma)

### GitHub Pages
1. Buat repository baru di GitHub (boleh **private**)
2. Upload semua fail ke repository
3. Pergi ke **Settings → Pages → Source: main branch**
4. Dashboard anda akan boleh diakses melalui: `https://username.github.io/nama-repo`

### Netlify
1. Pergi ke [netlify.com](https://netlify.com) → Log masuk
2. Drag & drop folder `dashboard-penasihat` ke dalam Netlify
3. Netlify akan beri URL terus

### Akses Setempat (Tanpa Hosting)
> ⚠️ Fail `fetch()` tidak berfungsi jika dibuka terus dari fail system (file://).
> Anda perlu jalankan server setempat.

**Cara paling mudah (Node.js):**
```bash
npx serve .
```

**Atau (Python):**
```bash
python -m http.server 8080
```
Kemudian buka: `http://localhost:8080`

---

## Nota Penting

- Dashboard ini adalah **statik** — tiada server atau pangkalan data diperlukan
- Kata laluan disimpan dalam `data/password.json` — **jangan** masukkan maklumat sensitif kerana fail ini boleh diakses oleh sesiapa yang ada URL
- Sesi log masuk berlangsung selama **8 jam** sebelum perlu log masuk semula
- Dashboard berfungsi dengan semua pelayar moden (Chrome, Firefox, Edge, Safari)
