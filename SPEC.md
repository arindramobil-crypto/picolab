# PicoSim Lab — Spesifikasi Teknis

**PicoSim Lab** adalah simulator virtual **Raspberry Pi Pico** berbasis web (seperti Wokwi versi sederhana) untuk **pemula**. Seluruh simulasi rangkaian dan eksekusi kode Python berjalan **100% di sisi browser**, sedangkan Laravel berperan menyimpan daftar latihan, proyek pengguna, dan menyajikan halaman web.

---

## 1. Arsitektur

| Lapisan | Teknologi | Peran |
| :--- | :--- | :--- |
| **Browser (Client-side)** | SVG Interaktif + Vanilla JavaScript | Kanvas rangkaian drag/drop, pembuatan kabel, dan animasi komponen |
| **Circuit Solver** | Netlist Graph Solver (JS) | Menyelesaikan koneksi pin (Union-Find/BFS), arah arus, resistansi seri, dan state LED/Button/Buzzer |
| **Python Engine** | Skulpt (Client-side) | Menjalankan MicroPython di browser dengan modul mock `machine` (`Pin`, `PWM`, `ADC`) dan `time` (`sleep`, `sleep_ms`) |
| **Backend** | Laravel 13 (PHP 8.3+) + Blade + Tailwind CSS | Menyajikan halaman latihan, menyimpan/memuat proyek dengan `share_code` |
| **Database** | SQLite | Menyimpan tabel `lessons` dan `projects` |

> Tanpa React/Inertia, Livewire, Sanctum, Reverb, atau sistem login pada tahap awal agar arsitektur sederhana dan mudah dipelajari.

---

## 2. Format `circuit_json`

```json
{
  "components": [
    {
      "id": "pico-1",
      "type": "pico",
      "x": 120,
      "y": 80,
      "props": {}
    },
    {
      "id": "res-1",
      "type": "resistor",
      "x": 380,
      "y": 260,
      "props": { "ohms": 220 }
    },
    {
      "id": "led-1",
      "type": "led",
      "x": 460,
      "y": 260,
      "props": { "color": "red" }
    }
  ],
  "wires": [
    {
      "id": "wire-1",
      "from": { "componentId": "pico-1", "pin": "GP15" },
      "to": { "componentId": "res-1", "pin": "1" },
      "color": "#ef4444"
    },
    {
      "id": "wire-2",
      "from": { "componentId": "res-1", "pin": "2" },
      "to": { "componentId": "led-1", "pin": "A" },
      "color": "#f97316"
    },
    {
      "id": "wire-3",
      "from": { "componentId": "led-1", "pin": "C" },
      "to": { "componentId": "pico-1", "pin": "GND" },
      "color": "#1f2937"
    }
  ]
}
```

### Jenis Komponen yang Didukung (`type`)
- `pico` — Raspberry Pi Pico (40-pin)
- `led` — LED (`props.color`, pin `A` anoda / `C` katoda)
- `resistor` — Resistor (`props.ohms`, pin `1` / `2`)
- `button` — Push Button (`props.pressed`, pin `1` / `2`)
- `buzzer` — Buzzer aktif/pasif (`props.freq`, pin `+` / `-`)

---

## 3. Pinout Raspberry Pi Pico (40-Pin)

### Sisi Kiri (atas → bawah, Pin fisik 1–20)

| # | Nama | # | Nama |
| :---: | :--- | :---: | :--- |
| 1 | `GP0` | 11 | `GP8` |
| 2 | `GP1` | 12 | `GP9` |
| 3 | `GND` | 13 | `GND` |
| 4 | `GP2` | 14 | `GP10` |
| 5 | `GP3` | 15 | `GP11` |
| 6 | `GP4` | 16 | `GP12` |
| 7 | `GP5` | 17 | `GP13` |
| 8 | `GND` | 18 | `GND` |
| 9 | `GP6` | 19 | `GP14` |
| 10 | `GP7` | 20 | `GP15` |

### Sisi Kanan (bawah → atas, Pin fisik 21–40)

| # | Nama | # | Nama |
| :---: | :--- | :---: | :--- |
| 21 | `GP16` | 31 | `GP26` |
| 22 | `GP17` | 32 | `GP27` |
| 23 | `GND` | 33 | `GND` |
| 24 | `GP18` | 34 | `GP28` |
| 25 | `GP19` | 35 | `ADC_VREF` |
| 26 | `GP20` | 36 | `3V3` |
| 27 | `GP21` | 37 | `3V3_EN` |
| 28 | `GND` | 38 | `GND` |
| 29 | `GP22` | 39 | `VSYS` |
| 30 | `RUN` | 40 | `VBUS` |

---

## 4. Skema Database (SQLite)

### Tabel `lessons`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `bigint unsigned` | Primary Key | ID latihan |
| `slug` | `string` | UNIQUE | Pengenal URL untuk `?lesson=slug` |
| `level` | `integer` | NOT NULL | Tingkat kesulitan (1, 2, 3, …) |
| `title` | `string` | NOT NULL | Judul latihan |
| `description` | `text` | NOT NULL | Penjelasan singkat materi |
| `goal_text` | `text` | NOT NULL | Target yang harus dicapai peserta |
| `starter_circuit_json` | `json` | NOT NULL | Rangkaian awal latihan |
| `starter_code` | `text` | NOT NULL | Kode MicroPython awal |
| `expected_rules_json` | `json` | NOT NULL | Aturan pemeriksaan keberhasilan di browser |
| `created_at` / `updated_at` | `timestamp` | NULLABLE | Timestamps |

### Tabel `projects`
| Kolom | Tipe | Constraint | Keterangan |
| :--- | :--- | :--- | :--- |
| `id` | `bigint unsigned` | Primary Key | ID proyek |
| `share_code` | `string(8)` | UNIQUE | Kode unik 8 karakter untuk URL berbagi |
| `title` | `string` | NOT NULL | Judul proyek |
| `lesson_id` | `foreignId` | NULLABLE, `nullOnDelete` | Relasi opsional ke `lessons.id` |
| `circuit_json` | `json` | NOT NULL | Rangkaian tersimpan |
| `python_code` | `text` | NOT NULL | Kode MicroPython tersimpan |
| `created_at` / `updated_at` | `timestamp` | NULLABLE | Timestamps |

---

## 5. Daftar Halaman Web

| URL | Fungsi |
| :--- | :--- |
| `/` | Daftar latihan bertingkat (`lessons`) dan tombol **Mulai Kanvas Kosong** |
| `/sim` | Simulator kanvas kosong, atau memuat latihan bila ada `?lesson=slug` |
| `/sim/{share_code}` | Membuka kembali proyek yang sudah disimpan menggunakan `share_code` 8 karakter |
