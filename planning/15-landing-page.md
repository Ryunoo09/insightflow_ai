# PLAN-015 — Public Landing Page

> **Status:** Implemented (2026-12-02; TASK-1501..1506).
> **Sumber kebutuhan:** PRD §16.2 (tabel rute) dan §16.4.1 (Landing Page); journey "Tiba → landing → CTA".
> **Palet:** mengikuti PLAN-014 yang sudah diimplementasikan di `apps/web/src/index.css`.
> **Keputusan 2026-12-02:** redirect sesi memakai satu `refreshSession()` di background (bukan nol request); pratinjau memakai screenshot Playwright dari stack lokal; sesi absolut 1 jam diatur PLAN-016; file dikelompokkan minimal (halaman + FAQ + PageMeta).

## 1. Overview

Halaman publik pertama di `/` untuk pengunjung yang belum punya akun. Tujuannya menjelaskan nilai produk dan mengarahkan ke **Daftar** (`/register`) atau **Masuk** (`/login`).

Kondisi sekarang: route `/` hanya `<Navigate to="/app" replace />`, lalu `RequireAuth` melempar pengunjung tanpa sesi ke `/login`. Tidak ada halaman marketing.

Batasan: halaman **statis** — tanpa API, tanpa data dinamis, tanpa pelacakan. PRD mencatat SPA Vite tanpa SSR membuat SEO terbatas, dan itu diterima untuk MVP.

## 2. Design Contract (wajib)

### 2.1 Palet 60:30:10

| Peran | Warna | Hex |
|---|---|---|
| 60% | Cloud White | `#F8FAFC` |
| 30% | Cool Gray | `#E2E8F0` |
| 10% | Analytics Blue | `#2563EB` |
| Text | Charcoal | `#0F172A` |
| Secondary Text | Slate | `#64748B` |

### 2.2 Pemetaan token

| Token CSS | Nilai | Pemakaian di landing |
|---|---|---|
| `--ground` | `#F8FAFC` | Latar halaman (60%) |
| `--surface` | `#FFFFFF` | Kartu/pilar/panel |
| `--raised` | `#F8FAFC` | Blok sekunder di dalam kartu |
| `--active` | `#E2E8F0` | Pita/bagian penekan 30% (mis. strip "cara kerja") |
| `--border` / `--rule` | `#E2E8F0` | Garis struktur 1px, hairline |
| `--control` | `#CBD5E1` | Border input/kontrol, kotak putus-putus |
| `--text` | `#0F172A` | Judul dan teks utama |
| `--muted` | `#64748B` | Teks sekunder **di atas Cloud/putih** |
| `--muted-strong` | `#475569` | Teks sekunder **di atas Cool Gray** (6.15:1) |
| `--accent` / `--primary` / `--primary-fill` | `#2563EB` | CTA utama, ikon aksen (10%) |
| `--accent-ink` | `#1D4ED8` | Teks tautan/biru di atas latar terang |
| `--ring` | `#2563EB` | Fokus keyboard |

Aturan:
- Maksimum **satu tombol terisi biru** per layar (CTA utama "Coba Gratis" → `/register`); "Masuk" berupa tautan/ghost.
- `#64748B` tidak boleh dipakai di atas `#E2E8F0` (kontras 3.86:1 — gagal AA).
- Tanpa gradient, glow, blob, glass, parallax, atau shadow kecuali pada elemen yang benar-benar mengapung.
- Tidak ada emoji sebagai ikon; ikon memakai Lucide outline 16/20/24px.

### 2.3 Tipografi & ritme
- IBM Plex Sans (400/500/600) yang sudah di-self-host; body 14–16px, hero 36–44px/600, judul bagian 24–30px/600.
- Lebar baca maksimum 1280px, gutter 24px; satu `h1` per halaman.
- Spacing kelipatan 4px; radius 6 (kontrol), 8 (kartu), 16 (panel besar); border 1px `--border`.

### 2.4 Aksesibilitas & motion
- Kontras teks ≥4.5:1, komponen ≥3:1 (Cloud/Charcoal 17.06:1, Putih/Blue 5.17:1).
- Fokus terlihat (`--ring` 2px), urutan heading berurutan, tombol punya label kata kerja.
- Motion maksimal 150–250ms dan dimatikan pada `prefers-reduced-motion: reduce`.

## 3. Implementation Tasks

### Task ID: TASK-1501
**Task Name:** Rute publik & redirect sesi
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | Plan 03 (auth), Plan 14 (palet) |

**Steps:**
1. Buat `apps/web/src/features/marketing/pages/LandingPage.tsx`.
2. Ganti route `/` di `apps/web/src/App.tsx` dari `Navigate` menjadi `<LandingPage />`.
3. Pengunjung yang sudah punya sesi diarahkan ke `/app`; jangan memanggil `RequireAuth` di halaman publik.
4. Deteksi sesi: render landing langsung, panggil `refreshSession()` di background; sukses → `navigate("/app")`, gagal → tetap landing. Batalkan redirect bila path sudah bukan `/`.
5. Pastikan `/login`, `/register`, `/verify-otp` tetap dapat diakses dari landing.

**Expected Files:** `apps/web/src/App.tsx`, `apps/web/src/features/marketing/pages/LandingPage.tsx`, `apps/web/src/features/marketing/components/Faq.tsx`, `apps/web/src/features/marketing/components/PageMeta.tsx`.

**Acceptance:** buka `/` tanpa sesi → landing tampil; dengan sesi aktif → `/app`.

---

### Task ID: TASK-1502
**Task Name:** Hero + pratinjau produk
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Medium |
| Status | Done |
| Dependencies | TASK-1501 |

**Steps:**
1. Hero: value proposition satu kalimat + subkalimat, CTA **"Coba Gratis"** (`/register`, satu-satunya tombol biru terisi) dan tautan **"Masuk"** (`/login`).
2. Pratinjau: tangkapan layar produk nyata (analisis chat + chart), bukan mock data palsu. Diambil via Playwright dari stack lokal memakai sesi demo dan dataset yang benar-benar dihitung sistem; simpan di `apps/web/public/preview/` dan beri `alt` deskriptif.
3. Pratinjau harus jujur: tidak boleh menampilkan angka, testimoni, atau logo pelanggan yang tidak punya sumber.

**Expected Files:** `features/marketing/components/Hero.tsx`, `features/marketing/components/ProductPreview.tsx`, aset di `public/`.

**Acceptance:** hero terbaca di 390/768/1440; CTA menuju halaman yang benar; tidak ada klaim palsu.

---

### Task ID: TASK-1503
**Task Name:** Tiga pilar + cara kerja
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1501 |

**Steps:**
1. Tiga pilar: **Akurat** (angka dihitung DuckDB, bukan LLM), **Transparan** (plan + evidence dapat dibuka), **Aman** (isolasi workspace, OTP email).
2. "Cara kerja 3 langkah": Unggah CSV/XLSX → Tanya bahasa natural → Simpan temuan ke dashboard. Nomor langkah memakai teks, bukan warna saja.
3. Gunakan `--surface` + border 1px untuk pilar; strip cara kerja memakai `--active` (30%) dengan teks `--muted-strong`.

**Expected Files:** `features/marketing/components/Pillars.tsx`, `features/marketing/components/HowItWorks.tsx`.

**Acceptance:** tiga pilar dan tiga langkah tampil konsisten, tanpa ikon dekoratif berlebih.

---

### Task ID: TASK-1504
**Task Name:** FAQ privasi + footer
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1503 |

**Steps:**
1. FAQ (accordion native `details`/`summary` — tanpa dependency baru) minimal: data disimpan di mana, apakah data dikirim ke LLM, siapa yang bisa melihat dataset, cara menghapus data.
2. Jawaban harus sesuai perilaku nyata: LLM tidak menerima isi dataset mentah, kalkulasi di DuckDB lokal, isolasi per workspace.
3. Footer: wordmark InsightFlow AI, tautan Masuk/Daftar, tahun berjalan. Tanpa tautan sosial/pricing fiktif.

**Expected Files:** `features/marketing/components/Faq.tsx`, `features/marketing/components/Footer.tsx`.

**Acceptance:** accordion keyboard-operable (`aria-expanded`), jawaban tidak melebihi kemampuan sistem.

---

### Task ID: TASK-1505
**Task Name:** SEO dasar, performa, dan motion
| Field | Description |
|---|---|
| Priority | P2 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1502, TASK-1504 |

**Steps:**
1. `document.title` + `meta description` per halaman lewat komponen kecil (tanpa library SEO).
2. Gambar pratinjau memakai `loading="lazy"`, `decoding="async"`, ukuran eksplisit untuk mencegah CLS.
3. Hormati `prefers-reduced-motion`; tidak ada animasi otomatis yang menahan konten.
4. Catat di dokumen: SSR/prerender untuk SEO **tidak** termasuk MVP (OQ baru bila SEO jadi prioritas).

**Expected Files:** `features/marketing/components/PageMeta.tsx`, `apps/web/index.html` bila perlu.

**Acceptance:** tanpa layout shift saat pratinjau dimuat; motion mati saat reduced-motion.

---

### Task ID: TASK-1506
**Task Name:** Verifikasi & as-built
| Field | Description |
|---|---|
| Priority | P1 |
| Complexity | Small |
| Status | Done |
| Dependencies | TASK-1501..1505 |

**Steps:**
1. `npm run typecheck`, `npm run build`, `npm test`.
2. Verifikasi browser 3 lebar (390/768/1440): CTA menuju `/register` dan `/login`, redirect sesi aktif → `/app`, 0 console error.
3. Catat penyimpangan di §7.

**Acceptance:** ketiga perintah hijau; screenshot 3 lebar tanpa clipping.

## 4. Copy & Content Rules

- Bahasa Indonesia lugas; label tombol berupa kata kerja.
- Dilarang: logo pelanggan, testimoni, statistik adopsi, pricing, klaim performa tanpa sumber, "AI pasti benar".
- Boleh menyebut kemampuan nyata: upload CSV/XLSX, profil kualitas data, tanya bahasa natural, angka dari DuckDB, evidence, dashboard.
- Angka pada pratinjau hanya dari dataset contoh yang benar-benar dihitung sistem.

## 5. Security & Privacy

- Halaman statis: tidak ada data dinamis atau analytics pihak ketiga. Satu-satunya panggilan jaringan adalah `POST /auth/refresh` untuk mendeteksi sesi aktif; kegagalannya tidak memblokir render landing.
- Cookie tambahan `if_session` (non-HttpOnly, `Path=/`, berumur sama dengan sesi) hanya penanda agar pengunjung anonim tidak memanggil `/auth/refresh` dan tidak menghasilkan 401 di console. Cookie ini tidak berisi token atau data pengguna; server tetap otoritatif lewat `if_refresh` yang HttpOnly.
- Jangan menaruh data pengguna, token, atau isi dataset pada aset pratinjau.
- `GET /config/limits` tidak diperlukan di landing (hindari ketergantungan backend agar halaman tetap hidup saat API down).

## 6. Testing & Verification

| Level | Isi |
|---|---|
| Unit | `LandingPage` merender heading `h1`, dua CTA dengan `href` benar. |
| Integrasi | Route `/` tanpa sesi menampilkan landing; dengan sesi menuju `/app`. |
| Visual | 390/768/1440, tidak ada overflow horizontal, kontras sesuai §2.1. |
| Manual | Tab keyboard melewati semua CTA; FAQ dapat dibuka dengan Enter/Space. |

## 7. Risks & Open Questions

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Halaman marketing mulai memakai palet sendiri | Melanggar 60:30:10 | Semua warna dari token §2.2; review screenshot |
| Pratinjau berisi angka karangan | Klaim menyesatkan | Pakai hasil run nyata pada dataset contoh |
| SEO lemah (SPA tanpa SSR) | Sulit ditemukan mesin pencari | Diterima untuk MVP; prerender/SSG dicatat sebagai OQ |
| Satu tombol biru per layar dilanggar | Halaman terbaca biru | CTA "Masuk" sebagai tautan, bukan tombol terisi |
| Pratinjau hasil crop menyembunyikan sebagian UI | Konteks produk berkurang | Crop hanya membuang sidebar; chart, jawaban, dan bukti tetap terlihat |

### As-built (2026-12-02)

- Screenshot diambil dari stack lokal memakai sesi demo dan dataset yang benar-benar dihitung sistem; workspace/dataset demo diganti nama agar netral. File: `apps/web/public/preview/analysis.png` (788×820 CSS px) dan `dashboard.png` (1204×820 CSS px).
- Redirect sesi memakai satu `refreshSession()` di background hanya bila cookie penanda `if_session` ada.
- Verifikasi browser: 390/768/1440 tanpa overflow, 0 console error, fokus keyboard terlihat, reduced-motion mematikan transisi.

## 8. Definition of Done

- [x] `/` menampilkan landing statis sesuai PRD §16.4.1 (hero, pratinjau, 3 pilar, 3 langkah, FAQ, footer).
- [x] CTA **Daftar/Masuk** berfungsi; sesi aktif diarahkan ke `/app`.
- [x] Warna hanya dari palet §2.1 + token §2.2; tidak ada `#64748B` di atas `#E2E8F0`.
- [x] Maksimal satu tombol biru terisi; tanpa shadow/gradient/glow.
- [x] 390/768/1440 bebas overflow; keyboard dan reduced-motion diperiksa.
- [x] `npm run typecheck`, `npm run build`, `npm test` hijau.

## 9. Out of Scope

- Pricing, blog, changelog, testimoni, logo klien.
- SSR/SSG/prerender (P2, butuh OQ).
- Form kontak, waitlist, analytics, A/B test.
- Multi-bahasa (landing hanya Bahasa Indonesia).