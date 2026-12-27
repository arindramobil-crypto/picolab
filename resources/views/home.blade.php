<!DOCTYPE html>
<html lang="id" class="dark">
    <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>PicoSim Lab — Simulator Raspberry Pi Pico</title>
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    </head>
    <body class="flex min-h-screen flex-col bg-slate-950 text-slate-100 antialiased">
        <div class="mx-auto w-full max-w-5xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
            <header class="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <span class="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                        Simulator Browser 100% Client-Side
                    </span>
                    <h1 class="mt-3 text-3xl font-bold tracking-tight text-white">PicoSim Lab</h1>
                    <p class="mt-2 max-w-xl text-sm text-slate-400">
                        Belajar merangkai dan memprogram Raspberry Pi Pico langsung dari browser — tanpa perangkat keras fisik.
                    </p>
                </div>

                <a
                    href="{{ route('sim.index') }}"
                    class="inline-flex items-center justify-center rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-sky-400"
                >
                    Buka Simulator Kosong
                </a>
            </header>

            <section class="mt-12">
                <h2 class="text-sm font-semibold uppercase tracking-wider text-slate-400">Latihan Bertahap (Level 1 – 4)</h2>
                <div class="mt-4 grid gap-4 sm:grid-cols-2">
                    @forelse ($lessons as $lesson)
                        <article class="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-slate-700">
                            <div>
                                <span class="rounded-md bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-300">
                                    Level {{ $lesson->level }}
                                </span>
                                <h3 class="mt-3 text-base font-semibold text-white">{{ $lesson->title }}</h3>
                                <p class="mt-1.5 text-sm text-slate-400">{{ $lesson->description }}</p>
                            </div>
                            <a
                                href="{{ route('sim.index', ['lesson' => $lesson->slug]) }}"
                                class="mt-5 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-700"
                            >
                                Buka Latihan &rarr;
                            </a>
                        </article>
                    @empty
                        <div class="col-span-full rounded-2xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
                            Belum ada latihan tersedia. Klik <strong>Mulai Kanvas Kosong</strong> untuk bereksperimen.
                        </div>
                    @endforelse
                </div>
            </section>
        </div>

        <footer class="border-t border-slate-800/80 bg-slate-900/50 py-5 text-center text-xs text-slate-400">
            <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                &copy; {{ date('Y') }} <span class="font-medium text-slate-200">PicoSim Lab</span> &middot; Dibuat oleh <span class="font-semibold text-sky-300">MGMP Informatika Kab. Mojokerto</span>
            </div>
        </footer>
    </body>
</html>
