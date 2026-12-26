# PicoSim Lab

**PicoSim Lab** adalah simulator virtual **Raspberry Pi Pico** berbasis web (seperti Wokwi versi sederhana) untuk **pemula**. Seluruh simulasi rangkaian listrik dan eksekusi kode Python berjalan **100% di sisi browser** menggunakan **SVG interaktif**, **Netlist BFS Circuit Solver**, dan **Skulpt**, sedangkan **Laravel 13 + SQLite** menyimpan daftar latihan serta proyek yang bisa dibagikan.

Lihat spesifikasi teknis lengkap di [SPEC.md](SPEC.md).

---

## Fitur Utama

- **Kanvas Rangkaian SVG Interaktif (`/sim`)** — papan Raspberry Pi Pico 40-pin lengkap dengan tooltip pin, drag-and-drop komponen, kabel lengkung Bézier (`Esc` batal, `Delete` hapus), ganti warna kabel, zoom & reset tampilan.
- **Python Engine Skulpt Lokal** — berjalan offline dari `public/vendor/skulpt/` dengan mock modul `machine` (`Pin`, `OUT`, `IN`, `PULL_UP`, `PULL_DOWN`, `value()`, `on()`, `off()`, `toggle()`, `"LED"` onboard) dan `time` / `utime` (`sleep`, `sleep_ms` asynchronous, `ticks_ms`).
- **Diagnostik Rangkaian Real-Time** — memperingatkan otomatis bila lupa **GND**, **tanpa resistor pembatas arus**, atau **polaritas LED terbalik**.
- **4 Latihan Bertahap (Level 1 – 4)** — dilengkapi panel **Misi Belajar**, tombol **Cek Rangkaian**, dan **Lihat Contoh Jawaban** (dengan konfirmasi singkat).
- **Simpan, Bagikan & Unduh** — tombol **Simpan & Bagikan** menghasilkan tautan `/sim/{share_code}`, tombol **Salin Link Proyek**, dan **Unduh `main.py`** siap pakai di Thonny.
- **Referensi Cepat & Shortcut** — modal **Referensi** (`Pin.OUT`, `Pin.IN`, `time.sleep`, tips warna kabel) serta shortcut **`Ctrl + Enter`** untuk langsung menjalankan kode.

---

## Komponen Simulator yang Didukung

| Komponen | Keterangan | Pin / Properti |
| :--- | :--- | :--- |
| **Raspberry Pi Pico** | Papan 40-pin akurat (`GP0–GP28`, `GND`, `3V3`, `VSYS`, `VBUS`, `RUN`, `ADC_VREF`) | Port micro-USB, tombol `BOOTSEL`, LED onboard |
| **LED** | Warna merah, kuning, hijau, biru; kecerahan mengikuti resistor seri | `A` (anoda +), `C` (katoda -) |
| **Resistor** | Gelang warna dinamis (`220 Ω`, `330 Ω`, `1000 Ω`) | Kaki `1`, `2` |
| **Push Button** | Saklar tekan interaktif untuk input `PULL_UP` / `PULL_DOWN` | Kaki `1`, `2` |
| **Buzzer** | Indikator visual + nada Web Audio API (bisa di-mute) | `+`, `-` |

---

## Cara Menjalankan Proyek Secara Lokal

### Prasyarat
- **PHP 8.3+** (direkomendasikan 8.4) dengan ekstensi `pdo_sqlite`, `mbstring`, `openssl`, `curl`
- **Composer 2**
- **Node.js 20+ & npm**

### Langkah Instalasi

```bash
# 1. Pasang dependency PHP & frontend
composer install
npm install

# 2. Siapkan environment & key aplikasi
cp .env.example .env
php artisan key:generate

# 3. Buat file SQLite, migrasi, dan isi 4 latihan awal
touch database/database.sqlite
php artisan migrate --seed

# 4. Build asset frontend (Tailwind CSS + modul JS simulator)
npm run build

# 5. Jalankan server lokal
php artisan serve
```

Buka browser ke:
- **Beranda & Latihan:** `http://127.0.0.1:8000/`
- **Simulator Kosong:** `http://127.0.0.1:8000/sim`

---

## Cara Menambah Latihan Baru

1. Buka file [`database/seeders/LessonSeeder.php`](database/seeders/LessonSeeder.php).
2. Tambahkan item baru ke dalam array `$lessons` dengan format:
   - `slug` — pengenal unik untuk URL `?lesson=slug`
   - `level` — angka tingkat kesulitan
   - `title`, `description`, `goal_text`
   - `starter_circuit_json` — struktur `{ "components": [...], "wires": [...] }`
   - `starter_code` — kode MicroPython awal
   - `expected_rules_json` — aturan validasi untuk tombol **Cek Rangkaian** (`min_leds`, `min_buttons`, `required_pins`, `require_resistor`, `require_gnd`, `require_code_tokens`, `hint`)
3. Jalankan ulang seeder:
   ```bash
   php artisan db:seed --class=LessonSeeder
   ```

---

## Memindahkan `main.py` ke Raspberry Pi Pico Asli

1. Klik tombol **Unduh `main.py`** di header simulator `/sim`.
2. Pastikan papan **Raspberry Pi Pico** Anda sudah di-flash firmware **MicroPython** (`.uf2`).
3. Buka aplikasi **Thonny IDE**, lalu pilih interpreter **MicroPython (Raspberry Pi Pico)**.
4. Buka file `main.py` yang baru diunduh melalui **File → Open**.
5. Pilih **File → Save as… → Raspberry Pi Pico** dan simpan dengan nama **`main.py`**.
6. Hubungkan komponen fisik sesuai rangkaian di kanvas (gunakan **resistor 220–330 Ω** untuk LED!), lalu klik tombol **Run** di Thonny atau cabut-pasang USB agar berjalan otomatis.
