# 📰 Media Monitoring Platform - Backend API Service

Service backend berbasis **Node.js**, **TypeScript**, **Express.js**, dan **PostgreSQL** yang dirancang untuk mengolah, me-normalisasi, menyimpan, serta menyediakan API pencarian dan agregasi data *media mentions* (artikel berita & postingan media sosial).

---

## 🚀 1. Cara Menjalankan Aplikasi (Setup Guide)

> *Petunjuk di bawah ini dapat diikuti secara literal dari langkah pertama hingga endpoint dapat digunakan sepenuhnya.*

### Prasyarat:
- **Node.js**: v20.x atau lebih baru
- **npm**: v10.x atau lebih baru
- **PostgreSQL**: Berjalan di lokal (FlyEnv / PostgreSQL service di port `5432`) dengan user default `root` atau konfigurasi `.env`.

---

### Langkah 1: Clone Repository & Install Dependencies
Buka terminal/CMD, lalu jalankan:
```bash
git clone <repository-url>
cd beckend-people-and-pixel
npm install
```

---

### Langkah 2: Konfigurasi Environment & Migrasi SQL Otomatis
1. **File Environment**:
   File `.env` sudah disediakan secara otomatis dengan koneksi default PostgreSQL lokal:
   ```env
   PORT=3000
   HOST=0.0.0.0
   DATABASE_URL=postgres://root@localhost:5432/media_monitoring
   ```
   *(Sesuaikan `username` dan `password` pada `.env` jika PostgreSQL lokal Anda menggunakan konfigurasi berbeda).*

2. **Jalankan Script Migrasi Database Otomatis**:
   ```bash
   npm run db:migrate
   ```
   *✨ **Fitur Otomatis**: Script migrasi ini akan **otomatis mengecek & membuatkan database `media_monitoring`** jika belum ada, lalu meng-impor seluruh tabel & indeks dari [schema.sql](file:///d:/Code/Project/beckend-people-and-pixel/schema.sql) tanpa perlu Anda buat manual!*

3. *(Opsional)* **Mengosongkan Data Database Kapan Saja**:
   Jika ingin mengosongkan data untuk keperluan testing ulang dari nol, jalankan:
   ```bash
   npm run db:reset
   ```

---

### Langkah 3: Menjalankan Server API
Jalankan server backend dalam mode pengembangan (*watch mode*):
```bash
npm run dev
```
**Output Terminal:**
```text
🚀 Server running on http://localhost:3000
```
Server HTTP API Backend siap menerima request di **`http://localhost:3000`**.

---

### Langkah 4: Menguji API via Dashboard Web (Bootstrap 5 & DataTables)
Buka browser Anda dan akses:
```text
http://localhost:3000/
```
Dashboard web interaktif akan terbuka secara otomatis. Anda dapat menguji seluruh fungsi API (Trigger Ingestion, Filter Kata Kunci, Filter Source, Range Tanggal, & DataTables Paginasi) secara visual tanpa membutuhkan Postman.

---

### Langkah 5: Menjalankan Unit Test Perangkat Lunak
Untuk memverifikasi kebenaran fungsi normalisasi dan penguraian tanggal paling berisiko (*riskiest logic*):
```bash
npm test
```
**Output Vitest:**
```text
 ✓ tests/mentions.test.ts (4 tests)
 ✓ tests/normalizer.test.ts (11 tests)
 Test Files  2 passed (2) | Tests 15 passed (15)
```

---

## 📡 2. Dokumentasi API Endpoints

### 1. Bulk Ingest (Idempotent)
- **Endpoint**: `POST /internal/mentions/bulk`
- **Headers**: `Content-Type: application/json`
- **Deskripsi**: Menerima array record berita dari `seed_mentions.json`. Di-hit berkali-kali tidak akan menghasilkan data duplikat.
- **Contoh Perintah Curl**:
  ```bash
  curl -X POST http://localhost:3000/internal/mentions/bulk \
    -H "Content-Type: application/json" \
    --data-binary "@seed_mentions.json"
  ```
- **Contoh Respon JSON (200 OK)**:
  ```json
  {
    "message": "Ingestion process completed",
    "data": {
      "totalReceived": 15,
      "inserted": 14,
      "duplicatesSkipped": 1
    }
  }
  ```

---

### 2. Search Mentions
- **Endpoint**: `GET /mentions`
- **Query Parameters**:
  - `q` *(opsional)*: Pencarian kata kunci pada judul & konten (contoh: `?q=ringgit` atau `?q=MRT3`)
  - `source` *(opsional)*: Filter berdasarkan sumber media (contoh: `?source=The Star`)
  - `from` & `to` *(opsional)*: Filter tanggal publikasi format `YYYY-MM-DD` (contoh: `?from=2026-08-10&to=2026-08-12`)
  - `page` & `limit` *(opsional)*: Paginasi data (contoh: `?page=1&limit=10`)
- **Stable Sort Order**: Hasil diurutkan secara konsisten berdasarkan `published_at DESC NULLS LAST, id DESC`.
- **Contoh Respon JSON (200 OK)**:
  ```json
  {
    "data": [
      {
        "id": "65",
        "external_id": "nst-40199",
        "title": "Tourism arrivals up 15%",
        "content": "Malaysia recorded a significant surge in tourist arrivals...",
        "source": "New Straits Times",
        "published_at": "2026-08-15T08:30:00.000Z",
        "engagement": 1250
      }
    ],
    "pagination": {
      "total": 14,
      "page": 1,
      "limit": 10,
      "totalPages": 2
    }
  }
  ```

---

### 3. Aggregated Stats
- **Endpoint**: `GET /mentions/stats?group_by=source` atau `GET /mentions/stats?group_by=day`
- **Deskripsi**: Menghitung total akumulasi mentions per sumber media atau per tanggal publikasi.
- **Contoh Respon JSON (200 OK)**:
  ```json
  {
    "group_by": "source",
    "data": [
      { "key": "The Star", "source": "The Star", "count": 4 },
      { "key": "Malaysiakini", "source": "Malaysiakini", "count": 3 }
    ]
  }
  ```

---

## 🗄️ 3. Perancangan Skema Database (`schema.sql`) & Rationale

```sql
CREATE TABLE IF NOT EXISTS mentions (
    id BIGSERIAL PRIMARY KEY,
    external_id VARCHAR(100) UNIQUE NOT NULL,
    source VARCHAR(100) NOT NULL,
    title TEXT,
    content TEXT NOT NULL,
    raw_content TEXT,
    url TEXT,
    author VARCHAR(150),
    published_at TIMESTAMPTZ,
    engagement INT DEFAULT 0,
    content_hash VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mentions_published_at ON mentions (published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_mentions_source ON mentions (LOWER(source));
CREATE INDEX IF NOT EXISTS idx_mentions_fts ON mentions USING gin (
    to_tsvector('english', coalesce(title, '') || ' ' || content)
);
```

### **Alasan Memodelkan Skema Seperti Ini (*Rationale*):**
1. **`external_id VARCHAR(100) UNIQUE NOT NULL`**:
   Merupakan fondasi **Idempotensi** di tingkat database. Dengan membuat `external_id` sebagai `UNIQUE`, perintah SQL `ON CONFLICT (external_id) DO NOTHING` dapat menolak record duplikat secara atomik tanpa merusak data yang sudah ada.
2. **`TIMESTAMPTZ` (Timestamp with Time Zone)**:
   Dipilih untuk menangani variasi format tanggal dari berbagai sumber berita (ISO8601, SQL datetime, UK format `DD/MM/YYYY`, Unix timestamp) dan mengonversinya ke standar UTC universal.
3. **Pemisahan `content` (Teks Bersih) & `raw_content` (Teks Asli)**:
   - `content`: Menyimpan teks yang sudah dibersihkan dari tag HTML dan script injection berbahaya untuk keperluan pencarian yang aman.
   - `raw_content`: Menyimpan payload teks asli sebagai audit data mentah.
4. **Strategi Pengindeksan (*Indexing Performance*)**:
   - `idx_mentions_published_at`: Mempercepat klausa `ORDER BY published_at DESC` dan range filter tanggal `from`/`to`.
   - `idx_mentions_source`: Mempercepat agregasi `GROUP BY source` dan filtering per sumber.
   - `idx_mentions_fts`: Indeks **Full-Text Search (GIN)** PostgreSQL untuk pencarian kata kunci sangat cepat pada judul dan konten tanpa memperlambat query.

---

## 🔍 4. Aturan Deteksi Duplikat (*Duplicate-Detection Rules*) & Alasannya

Sistem menggunakan strategi deduplikasi 2 tingkat (*Dual-Tier Deduplication*):

1. **Aturan 1: Exact External ID Constraint (Database Level)**:
   - **Alasan**: Mencegah duplikasi data ketika endpoint `POST /internal/mentions/bulk` dipanggil berkali-kali (*Idempotent*).
   - **Mekanisme**: Jika `external_id` (seperti `"str-99120"`) sudah ada di database, PostgreSQL secara otomatis mengabaikan baris tersebut lewat perintah `ON CONFLICT (external_id) DO NOTHING`.

2. **Aturan 2: In-Memory Batch Payload Filter (Memory Level)**:
   - **Alasan**: Efisiensi memori & query. Jika payload JSON yang dikirimkan dalam 1 request memuat `external_id` yang sama beberapa kali, sistem tidak perlu membuang-buang koneksi query ke database.
   - **Mekanisme**: Menggunakan struktur data `Set` (`seenExternalIds`) untuk memfilter item duplikat di memori JavaScript sebelum query SQL dijalankan.

3. **Aturan 3: Content SHA-256 Hash (`content_hash`)**:
   - **Alasan**: Mengidentifikasi kesamaan konten berita antar sumber media berbeda.
   - **Mekanisme**: Menghasilkan hash unik SHA-256 dari kombinasi `title + cleaned_content + source`.

---

## 💡 5. Asumsi yang Diambil (*Assumptions Made*)

Ketika brief proyek tidak memberikan spesifikasi eksplisit, saya mengambil asumsi teknis berikut:

1. **Format Tanggal Naive**: Tanggal yang dikirimkan tanpa zona waktu offset (seperti `"2026-08-15 08:30:00"`) diasumsikan berpatokan pada zona waktu UTC. Format angka tanggal `DD/MM/YYYY` dikenali sebagai standar UK/Internasional.
2. **Sanitasi HTML & XSS**: Semua tag HTML (`<p>`, `<div>`, `<b>`) dan script injection (`<script>alert(1)</script>`) dibersihkan demi keamanan dari XSS injection. Karakter emoji 4-byte disanitasi secara aman agar kompatibel di semua enkoding PostgreSQL.
3. **Engagement Count**: Angka engagement berformat string koma seperti `"1,204"` dibersihkan menjadi tipe data integer `1204`. Jika bernilai `null` atau tidak valid, diasumsikan bernilai `0`.

---

## ⚖️ 6. Trade-offs yang Secara Sadar Diterima (*Trade-offs Accepted*)

1. **Raw SQL Driver (`pg`) vs ORM (Prisma / TypeORM)**:
   - **Trade-off**: Menulis query SQL manual membutuhkan kehati-hatian ekstra pada penanganan parameter.
   - **Alasan**: Menghindari overhead memori dan *auto-magic* dari ORM, memberikan kontrol 100% atas klausa `ON CONFLICT DO NOTHING`, `ILIKE`, `TO_CHAR`, dan performa indeks PostgreSQL.
2. **Tanpa Docker (Local Native Setup)**:
   - **Trade-off**: Pengguna harus memiliki PostgreSQL yang berjalan di lingkungan lokal.
   - **Alasan**: Memudahkan eksekusi proyek secara langsung di atas FlyEnv / PostgreSQL lokal tanpa kerumitan konfigurasi container Docker.
3. **Paginasi OFFSET-based vs Cursor-based**:
   - **Trade-off**: `OFFSET` dapat sedikit melambat jika membaca data di halaman ke-1.000+.
   - **Alasan**: Jauh lebih sederhana dan fleksibel untuk kebutuhan pencarian dengan berbagai kombinasi filter (`q`, `source`, `from`, `to`).

---

## ⏱️ 7. Waktu Pengerjaan & Sesi (*Time Spent*)

- **Total Waktu Pengerjaan**: **~3 Jam**
- **Pembagian Sesi**:
  - **Sesi 1 (1.5 Jam)**: Analisis *brief*, perancangan skema `schema.sql`, script migrasi otomatis `migrate.ts`, dan pengembangan modul data normalizer & unit test (`normalizer.test.ts`).
  - **Sesi 2 (1.5 Jam)**: Pembangunan Express routes, controllers, services (`ingestService`, `mentionsService`, `statsService`), integrasi UI Dashboard Bootstrap 5 + DataTables (`index.html`), serta dokumentasi proyek.

---

## 🔮 8. "With another week, I would…"

Jika diberikan waktu 1 minggu tambahan untuk mengembangkan proyek ini lebih jauh, saya akan menambahkan:

1. **Fuzzy Text Deduplication**:
   Mengintegrasikan algoritma *Levenshtein Distance* atau *MinHash / LSH* untuk mendeteksi kemiripan artikel berita hingga 90%+ meskipun judul dan isi sedikit berbeda antar media.
2. **Asynchronous Background Processing Queue**:
   Menggunakan **Redis** dan **BullMQ** untuk memproses *bulk ingestion* bernilai jutaan baris secara *asynchronous / worker thread* tanpa menahan *HTTP response time*.
3. **API Rate Limiting & JWT Authentication**:
   Menambahkan middleware autentikasi token JWT serta *Rate Limiter* (`express-rate-limit`) untuk melindungi endpoint `/internal/mentions/bulk` dari penyalahgunaan.
4. **Fitur Export Data (CSV / PDF)**:
   Menambahkan tombol ekspor laporan hasil pencarian dan grafik agregasi langsung ke format CSV atau PDF pada dashboard web.
