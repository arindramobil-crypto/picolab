<!DOCTYPE html>
<html lang="id" class="dark">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="csrf-token" content="{{ csrf_token() }}" />
        <title>{{ $projectTitle }} — PicoSim Lab</title>
        <script src="{{ asset('vendor/skulpt/skulpt.min.js') }}" defer></script>
        <script src="{{ asset('vendor/skulpt/skulpt-stdlib.js') }}" defer></script>
        @vite(['resources/css/app.css', 'resources/js/sim/app.js'])
    </head>
    <body class="flex min-h-screen flex-col bg-slate-950 text-slate-100 antialiased lg:h-screen lg:overflow-hidden">
        {{-- Header Atas --}}
        <header class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/95 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
            <div class="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                <a href="{{ route('home') }}" class="flex items-center gap-2 text-sm font-bold tracking-tight text-white hover:text-sky-300">
                    <span class="inline-flex size-7 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">P</span>
                    <span>PicoSim Lab</span>
                </a>
                <span class="hidden text-slate-700 sm:inline">|</span>
                <input
                    id="sim-project-title"
                    type="text"
                    value="{{ $projectTitle }}"
                    aria-label="Judul proyek"
                    class="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs font-medium text-slate-100 outline-none focus:border-sky-500 sm:w-56 sm:px-2.5"
                />
                @if ($lesson)
                    <span class="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                        Level {{ $lesson->level }}
                    </span>
                @endif
            </div>

            <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                    id="btn-open-ref"
                    type="button"
                    class="inline-flex cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800/70 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-slate-800 sm:px-2.5 sm:py-1.5 sm:text-xs"
                    title="Referensi cepat pinout & kode MicroPython"
                >
                    ? <span class="ml-1 hidden sm:inline">Referensi</span>
                </button>
                <button
                    id="btn-run"
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
                    title="Jalankan kode (Ctrl + Enter)"
                >
                    &#9654; <span class="hidden sm:inline">Jalankan (Run)</span><span class="sm:hidden">Run</span>
                </button>
                <button
                    id="btn-stop"
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
                >
                    &#9632; <span class="hidden sm:inline">Berhenti (Stop)</span><span class="sm:hidden">Stop</span>
                </button>
                <button
                    id="btn-download-py"
                    type="button"
                    class="inline-flex cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 sm:px-2.5 sm:py-1.5 sm:text-xs"
                    title="Unduh kode sebagai main.py untuk Thonny"
                >
                    &#8595; <span class="ml-1">main.py</span>
                </button>
                <button
                    id="btn-export-json"
                    type="button"
                    class="inline-flex cursor-pointer items-center rounded-lg border border-teal-600/60 bg-teal-950/50 px-2 py-1 text-[11px] font-medium text-teal-200 transition hover:bg-teal-900/60 sm:px-2.5 sm:py-1.5 sm:text-xs"
                    title="Simpan rangkaian & kode ke perangkat sebagai file .picosim.json"
                >
                    &#8595; <span class="ml-1 hidden sm:inline">Simpan Lokal</span><span class="ml-1 sm:hidden">Lokal</span>
                </button>
                <button
                    id="btn-import-json"
                    type="button"
                    class="inline-flex cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-slate-700 sm:px-2.5 sm:py-1.5 sm:text-xs"
                    title="Buka file proyek .picosim.json dari perangkat Anda"
                >
                    &#8593; <span class="ml-1 hidden sm:inline">Buka File</span><span class="ml-1 sm:hidden">Buka</span>
                </button>
                <input
                    id="sim-import-file"
                    type="file"
                    accept=".json,.picosim.json,application/json"
                    class="hidden"
                />
                <button
                    id="btn-save"
                    type="button"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-sky-400 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
                >
                    <span class="hidden sm:inline">Simpan &amp; Bagikan</span><span class="sm:hidden">Bagikan</span>
                </button>
                <button
                    id="btn-copy-link"
                    type="button"
                    class="{{ $shareCode ? 'inline-flex' : 'hidden' }} cursor-pointer items-center rounded-lg border border-sky-500/50 bg-sky-950/60 px-2 py-1 text-[11px] font-medium text-sky-200 transition hover:bg-sky-900/70 sm:px-2.5 sm:py-1.5 sm:text-xs"
                >
                    <span class="hidden sm:inline">Salin Link Proyek</span><span class="sm:hidden">Salin</span>
                </button>
                <button
                    id="btn-reset"
                    type="button"
                    class="inline-flex cursor-pointer items-center rounded-lg border border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 sm:px-2.5 sm:py-1.5 sm:text-xs"
                >
                    Reset
                </button>
            </div>
        </header>

        {{-- Tata Letak 2 Panel (Desktop: 58% kiri / 42% kanan, Layar kecil: menumpuk rapi) --}}
        <main class="flex flex-1 flex-col gap-0 lg:flex-row lg:overflow-hidden">
            {{-- Panel Kiri: Kanvas Rangkaian (~58%) --}}
            <section class="flex flex-col border-b border-slate-800 lg:min-h-0 lg:w-[58%] lg:border-r lg:border-b-0">
                {{-- Toolbar Tambah Komponen --}}
                <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-3 py-2">
                    <div class="flex flex-wrap items-center gap-1.5">
                        <div class="inline-flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
                            <button
                                type="button"
                                data-add-component="led"
                                class="cursor-pointer px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700"
                            >
                                + LED
                            </button>
                            <select
                                id="sim-led-color-select"
                                aria-label="Warna LED"
                                class="border-l border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-300 outline-none"
                            >
                                <option value="red">Merah</option>
                                <option value="yellow">Kuning</option>
                                <option value="green">Hijau</option>
                                <option value="blue">Biru</option>
                            </select>
                        </div>

                        <div class="inline-flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
                            <button
                                type="button"
                                data-add-component="resistor"
                                class="cursor-pointer px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700"
                            >
                                + Resistor
                            </button>
                            <select
                                id="sim-resistor-select"
                                aria-label="Nilai Resistor"
                                class="border-l border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-300 outline-none"
                            >
                                <option value="220">220 Ω</option>
                                <option value="330">330 Ω</option>
                                <option value="1000">1000 Ω</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            data-add-component="button"
                            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700"
                        >
                            + Push Button
                        </button>

                        <button
                            type="button"
                            data-add-component="buzzer"
                            class="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700"
                        >
                            + Buzzer
                        </button>
                    </div>

                    <div class="flex items-center gap-1">
                        <button id="btn-mute-audio" type="button" class="mr-1 cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-[11px] hover:bg-slate-800" title="Toggle suara buzzer">🔊 Audio On</button>
                        <button id="btn-zoom-out" type="button" class="cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-xs hover:bg-slate-800" title="Perkecil">−</button>
                        <button id="btn-zoom-reset" type="button" class="cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-[11px] hover:bg-slate-800" title="Reset tampilan">100%</button>
                        <button id="btn-zoom-in" type="button" class="cursor-pointer rounded border border-slate-700 px-2 py-0.5 text-xs hover:bg-slate-800" title="Perbesar">+</button>
                    </div>
                </div>

                {{-- Area Kanvas SVG --}}
                <div class="relative h-[400px] overflow-hidden bg-slate-950 sm:h-[460px] lg:h-auto lg:flex-1">
                    <svg id="sim-canvas-svg" class="block h-full w-full touch-none select-none"></svg>

                    {{-- Tooltip Hover Pin --}}
                    <div
                        id="sim-pin-tooltip"
                        class="pointer-events-none absolute hidden rounded-lg border border-slate-700 bg-slate-900/95 px-2.5 py-1 text-[11px] font-medium text-sky-200 shadow-lg"
                    ></div>

                    {{-- Inspector Komponen / Kabel Terpilih --}}
                    <div
                        id="sim-inspector"
                        class="absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 px-3 py-2 shadow-xl"
                    ></div>

                    <div class="pointer-events-none absolute top-2.5 right-3 hidden rounded-md bg-slate-900/80 px-2 py-1 text-[10px] text-slate-400 sm:block">
                        Klik pin → pin untuk kabel &middot; Esc batal &middot; Delete hapus
                    </div>
                </div>
            </section>

            {{-- Panel Kanan: Editor Kode Python & Console (~42%) --}}
            <section class="flex min-h-[420px] flex-col bg-slate-900/40 lg:min-h-0 lg:w-[42%]">
                @if ($lesson)
                    <div class="border-b border-slate-800 bg-sky-950/35 px-4 py-3 text-xs">
                        <div class="flex flex-wrap items-start justify-between gap-2">
                            <div class="min-w-0 flex-1">
                                <span class="font-semibold uppercase tracking-wider text-sky-400">Misi Belajar · Level {{ $lesson->level }}</span>
                                <p class="mt-1 text-slate-200">{{ $lesson->goal_text }}</p>
                            </div>
                            <div class="flex shrink-0 flex-wrap items-center gap-1.5">
                                <button
                                    id="btn-show-answer"
                                    type="button"
                                    class="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
                                >
                                    Lihat Contoh Jawaban
                                </button>
                                <button
                                    id="btn-check-mission"
                                    type="button"
                                    class="cursor-pointer rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                                >
                                    Cek Rangkaian
                                </button>
                            </div>
                        </div>
                        <div id="sim-mission-feedback" class="mt-2 hidden rounded-lg border px-2.5 py-1.5 text-xs"></div>
                    </div>
                @endif

                <div class="flex flex-1 flex-col gap-2 overflow-hidden p-3">
                    <div class="flex items-center justify-between">
                        <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">main.py (MicroPython)</span>
                        <span class="text-[11px] text-slate-500">Ctrl+Enter = Run &middot; Tab = 4 spasi</span>
                    </div>
                    <div id="sim-editor-host" class="min-h-[220px] flex-1"></div>
                </div>

                {{-- Console Output --}}
                <div class="flex h-44 flex-col border-t border-slate-800 bg-slate-950">
                    <div class="flex items-center justify-between border-b border-slate-800/80 px-3 py-1.5">
                        <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Console Output</span>
                        <button id="btn-clear-console" type="button" class="cursor-pointer text-[11px] text-slate-400 hover:text-slate-200">
                            Bersihkan
                        </button>
                    </div>
                    <div
                        id="sim-console"
                        class="flex-1 overflow-y-auto px-3 py-2 font-mono text-xs leading-relaxed"
                    ></div>
                </div>
            </section>
        </main>

        {{-- Footer Identitas Pembuat --}}
        <footer class="shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 py-1.5 text-center text-[11px] text-slate-400">
            &copy; {{ date('Y') }} <span class="font-medium text-slate-200">PicoSim Lab</span> &middot; Dibuat oleh <span class="font-semibold text-sky-300">MGMP Informatika Kab. Mojokerto</span>
        </footer>

        {{-- Modal Referensi Cepat Pinout & Kode --}}
        <div
            id="sim-ref-modal"
            class="fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sim-ref-title"
        >
            <div class="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
                <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h2 id="sim-ref-title" class="text-base font-semibold text-white">Referensi Cepat Pinout &amp; MicroPython</h2>
                    <button id="btn-close-ref" type="button" class="cursor-pointer rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white">
                        Tutup &#10005;
                    </button>
                </div>

                <div class="mt-4 grid gap-4 text-xs sm:grid-cols-2">
                    <div>
                        <h3 class="font-semibold text-sky-300">Output Digital (<code>Pin.OUT</code>)</h3>
                        <pre class="mt-1.5 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-200">from machine import Pin
led = Pin(15, Pin.OUT)
led.on()      # Nyalakan (HIGH)
led.off()     # Matikan (LOW)
led.toggle()  # Balik status</pre>
                    </div>

                    <div>
                        <h3 class="font-semibold text-sky-300">Input Tombol (<code>Pin.IN</code>)</h3>
                        <pre class="mt-1.5 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-200">from machine import Pin
btn = Pin(14, Pin.IN, Pin.PULL_UP)
if btn.value() == 0:
    print("Tombol ditekan!")</pre>
                    </div>

                    <div>
                        <h3 class="font-semibold text-sky-300">Jeda Waktu (<code>time.sleep</code>)</h3>
                        <pre class="mt-1.5 overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-slate-200">import time
while True:
    led.toggle()
    time.sleep(0.5)     # 0.5 detik
    # time.sleep_ms(200) # 200 ms</pre>
                    </div>

                    <div>
                        <h3 class="font-semibold text-sky-300">Tips Warna Kabel</h3>
                        <ul class="mt-1.5 space-y-1.5 rounded-lg bg-slate-950 p-3 text-[11px] text-slate-300">
                            <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-red-500"></span> <strong>Merah:</strong> Daya / sinyal positif (GPx, 3V3)</li>
                            <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-slate-600"></span> <strong>Hitam:</strong> GND (0V / negatif)</li>
                            <li class="flex items-center gap-2"><span class="size-2.5 rounded-full bg-yellow-400"></span> <strong>Kuning / Hijau / Biru:</strong> Sinyal tambahan &amp; tombol</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>

        <script>
            window.__PICOSIM_BOOT__ = {
                lessonId: @json($lesson?->id),
                shareCode: @json($shareCode),
                shareUrl: @json($shareCode ? route('sim.show', $shareCode) : null),
                expectedRules: @json($lesson?->expected_rules_json),
                starterCode: @json($lesson?->starter_code),
                initialCircuit: @json($initialCircuit),
                initialCode: @json($initialCode),
            };
        </script>
    </body>
</html>
