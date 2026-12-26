import { PicoCanvas } from './canvas.js';
import { createPythonEditor } from './editor.js';
import { PythonRunner } from './python-runner.js';
import { evaluateCircuit, isPinPulledHigh, isPinPulledLow } from './solver.js';

/**
 * Inisialisasi halaman /sim PicoSim Lab lengkap dengan Netlist Solver & Skulpt.
 */
document.addEventListener('DOMContentLoaded', () => {
    const boot = window.__PICOSIM_BOOT__ || {};
    const svg = document.getElementById('sim-canvas-svg');
    if (!svg) return;

    const consoleEl = document.getElementById('sim-console');
    const titleInput = document.getElementById('sim-project-title');
    const tooltipEl = document.getElementById('sim-pin-tooltip');
    const inspectorEl = document.getElementById('sim-inspector');
    const editorHost = document.getElementById('sim-editor-host');
    const muteBtn = document.getElementById('btn-mute-audio');

    let isMuted = false;
    let audioCtx = null;
    let buzzerOsc = null;
    let lastWarningsKey = '';

    const updateBuzzerAudio = (active) => {
        if (!active || isMuted) {
            if (buzzerOsc) {
                try {
                    buzzerOsc.stop();
                    buzzerOsc.disconnect();
                } catch {}
                buzzerOsc = null;
            }
            return;
        }
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (!buzzerOsc) {
                buzzerOsc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                buzzerOsc.type = 'square';
                buzzerOsc.frequency.value = 880;
                gain.gain.value = 0.04;
                buzzerOsc.connect(gain);
                gain.connect(audioCtx.destination);
                buzzerOsc.start();
            }
        } catch {}
    };

    const logLine = (text, level = 'info') => {
        if (!consoleEl) return;
        const colors = {
            info: 'text-slate-300',
            ok: 'text-emerald-400',
            warn: 'text-amber-300',
            error: 'text-rose-400',
        };
        const row = document.createElement('div');
        row.className = `${colors[level] || colors.info} whitespace-pre-wrap`;
        row.textContent = text;
        consoleEl.appendChild(row);
        consoleEl.scrollTop = consoleEl.scrollHeight;
    };

    let runner = null;

    const refreshCircuitState = (pinStates = {}) => {
        const circuit = canvas.exportCircuitJson();
        const result = evaluateCircuit(circuit, pinStates);
        canvas.applySolverResult(result);

        const anyBuzzer = Object.values(result.buzzers).some((b) => b.active);
        updateBuzzerAudio(anyBuzzer);

        const key = result.warnings.join('|');
        if (key !== lastWarningsKey) {
            lastWarningsKey = key;
            for (const warn of result.warnings) {
                logLine(`[Diagnostik] ${warn}`, 'warn');
            }
        }
    };

    const DRAFT_KEY = 'picosim_blank_draft_v1';
    const isBlankCanvas = !boot.lessonId && !boot.shareCode;
    let draftTimer = null;

    const saveLocalDraft = () => {
        if (!isBlankCanvas) return;
        clearTimeout(draftTimer);
        draftTimer = setTimeout(() => {
            try {
                const draft = {
                    title: titleInput?.value?.trim() || 'Proyek Baru',
                    circuit_json: canvas.exportCircuitJson(),
                    python_code: editor.getValue(),
                    saved_at: new Date().toISOString(),
                };
                localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
            } catch {
                // Abaikan bila localStorage penuh atau diblokir browser
            }
        }, 300);
    };

    const canvas = new PicoCanvas({
        svg,
        tooltipEl,
        inspectorEl,
        onChange: () => {
            refreshCircuitState(runner ? runner.pinStates : {});
            saveLocalDraft();
        },
        onLog: (msg) => logLine(msg, 'info'),
    });

    const editor = createPythonEditor(editorHost, boot.initialCode || '', () => {
        saveLocalDraft();
    });

    titleInput?.addEventListener('input', saveLocalDraft);

    runner = new PythonRunner({
        onPrint: (line) => logLine(line, 'info'),
        onError: (msg) => logLine(msg, 'error'),
        onPinChange: (_pinName, _val, allStates) => {
            refreshCircuitState(allStates);
        },
        onReadPin: (gpioNum, pull) => {
            const circuit = canvas.exportCircuitJson();
            if (pull === 1) {
                // PULL_UP: 0 jika tombol ke GND ditekan, selain itu 1
                return isPinPulledLow(circuit, gpioNum) ? 0 : 1;
            }
            if (pull === 2) {
                // PULL_DOWN: 1 jika tombol ke 3V3 ditekan, selain itu 0
                return isPinPulledHigh(circuit, gpioNum) ? 1 : 0;
            }
            return isPinPulledHigh(circuit, gpioNum) ? 1 : 0;
        },
        onStop: () => {
            lastWarningsKey = '';
            refreshCircuitState({});
        },
    });

    // Muat draft lokal otomatis bila berada di kanvas kosong /sim
    let restoredDraft = false;
    if (isBlankCanvas) {
        try {
            const rawDraft = localStorage.getItem(DRAFT_KEY);
            if (rawDraft) {
                const draft = JSON.parse(rawDraft);
                if (draft && draft.circuit_json && typeof draft.python_code === 'string') {
                    canvas.loadCircuitJson(draft.circuit_json);
                    editor.setValue(draft.python_code);
                    if (titleInput && draft.title) titleInput.value = draft.title;
                    restoredDraft = true;
                }
            }
        } catch {
            // Abaikan draft rusak
        }
    }

    if (!restoredDraft) {
        canvas.loadCircuitJson(boot.initialCircuit || { components: [], wires: [] });
    }
    refreshCircuitState({});
    if (restoredDraft) {
        logLine('[Auto-Save] Draft proyek lokal sebelumnya berhasil dipulihkan dari browser.', 'ok');
    }

    // Ekspos API di window untuk debugging/pengujian
    window.picoSim = {
        canvas,
        editor,
        runner,
        evaluateCircuit,
        exportCircuitJson: () => canvas.exportCircuitJson(),
        loadCircuitJson: (data) => {
            canvas.loadCircuitJson(data);
            refreshCircuitState(runner.pinStates);
        },
        log: logLine,
    };

    // Tombol Mute Buzzer Audio
    muteBtn?.addEventListener('click', () => {
        isMuted = !isMuted;
        muteBtn.textContent = isMuted ? '🔇 Audio Off' : '🔊 Audio On';
        if (isMuted) updateBuzzerAudio(false);
    });

    // Toolbar tambah komponen
    document.querySelectorAll('[data-add-component]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.addComponent;
            const props = {};
            if (type === 'led') {
                const colorSel = document.getElementById('sim-led-color-select');
                props.color = colorSel ? colorSel.value : 'red';
            } else if (type === 'resistor') {
                const ohmSel = document.getElementById('sim-resistor-select');
                props.ohms = ohmSel ? Number(ohmSel.value) : 220;
            }
            const comp = canvas.addComponent(type, props);
            if (comp) {
                logLine(`[Kanvas] Ditambahkan: ${type.toUpperCase()} (${comp.id})`, 'info');
            }
        });
    });

    // Kontrol zoom
    document.getElementById('btn-zoom-in')?.addEventListener('click', () => canvas.zoomIn());
    document.getElementById('btn-zoom-out')?.addEventListener('click', () => canvas.zoomOut());
    document.getElementById('btn-zoom-reset')?.addEventListener('click', () => canvas.resetView());

    // Bersihkan console
    document.getElementById('btn-clear-console')?.addEventListener('click', () => {
        if (consoleEl) consoleEl.innerHTML = '';
        lastWarningsKey = '';
    });

    let currentShareCode = boot.shareCode || null;
    let currentShareUrl = boot.shareUrl || null;
    const copyLinkBtn = document.getElementById('btn-copy-link');
    const refModal = document.getElementById('sim-ref-modal');

    const runCode = async () => {
        lastWarningsKey = '';
        logLine('[Sim] Menjalankan main.py...', 'ok');
        await runner.run(editor.getValue());
    };

    // Shortcut Ctrl + Enter untuk langsung menjalankan kode
    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            runCode();
        }
    });

    // Tombol Unduh main.py siap pakai di Thonny / Pico fisik
    document.getElementById('btn-download-py')?.addEventListener('click', () => {
        const code = editor.getValue();
        const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'main.py';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        logLine('[Unduh] File main.py berhasil diunduh — siap dibuka di Thonny!', 'ok');
    });

    // Tombol Simpan Lokal (.picosim.json) ke perangkat pengguna
    document.getElementById('btn-export-json')?.addEventListener('click', () => {
        const title = titleInput?.value?.trim() || 'Proyek PicoSim';
        const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'proyek-picosim';
        const data = {
            app: 'picosim-lab',
            version: 1,
            title,
            circuit_json: canvas.exportCircuitJson(),
            python_code: editor.getValue(),
            saved_at: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeSlug}.picosim.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        logLine(`[Simpan Lokal] Berhasil mengunduh ${safeSlug}.picosim.json ke perangkat Anda.`, 'ok');
    });

    // Tombol Buka File (.picosim.json) dari perangkat pengguna
    const importInput = document.getElementById('sim-import-file');
    document.getElementById('btn-import-json')?.addEventListener('click', () => {
        importInput?.click();
    });
    importInput?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            if (!data.circuit_json || !Array.isArray(data.circuit_json.components)) {
                throw new Error('Format file bukan proyek PicoSim Lab yang valid.');
            }
            runner.stop();
            updateBuzzerAudio(false);
            if (titleInput && data.title) titleInput.value = data.title;
            canvas.loadCircuitJson(data.circuit_json);
            if (typeof data.python_code === 'string') {
                editor.setValue(data.python_code);
            }
            lastWarningsKey = '';
            refreshCircuitState({});
            saveLocalDraft();
            logLine(`[Buka File] Proyek "${data.title || file.name}" berhasil dimuat dari perangkat!`, 'ok');
        } catch (err) {
            logLine(`[Error] Gagal membuka file proyek: ${err.message}`, 'error');
        } finally {
            importInput.value = '';
        }
    });

    // Tombol Lihat Contoh Jawaban (dengan konfirmasi singkat)
    document.getElementById('btn-show-answer')?.addEventListener('click', () => {
        if (!boot.starterCode) return;
        const ok = window.confirm('Yakin ingin menampilkan contoh jawaban ke editor? Coba selesaikan sendiri dulu bila belum sempat.');
        if (!ok) return;
        editor.setValue(boot.starterCode);
        logLine('[Misi] Contoh jawaban dimuat ke editor main.py.', 'info');
    });

    // Tombol Salin Link Proyek
    copyLinkBtn?.addEventListener('click', async () => {
        const target = currentShareUrl || window.location.href;
        try {
            await navigator.clipboard.writeText(target);
            const old = copyLinkBtn.textContent;
            copyLinkBtn.textContent = '✓ Tersalin!';
            setTimeout(() => { copyLinkBtn.textContent = old; }, 1800);
            logLine(`[Salin] Tautan proyek disalin: ${target}`, 'ok');
        } catch {
            logLine(`[Salin] Salin manual tautan ini: ${target}`, 'info');
        }
    });

    // Modal Referensi Cepat
    const openRef = () => {
        refModal?.classList.remove('hidden');
        refModal?.classList.add('flex');
    };
    const closeRef = () => {
        refModal?.classList.add('hidden');
        refModal?.classList.remove('flex');
    };
    document.getElementById('btn-open-ref')?.addEventListener('click', openRef);
    document.getElementById('btn-close-ref')?.addEventListener('click', closeRef);
    refModal?.addEventListener('click', (e) => {
        if (e.target === refModal) closeRef();
    });

    // Tombol Jalankan (Run)
    document.getElementById('btn-run')?.addEventListener('click', runCode);

    // Tombol Berhenti (Stop)
    document.getElementById('btn-stop')?.addEventListener('click', () => {
        runner.stop();
        updateBuzzerAudio(false);
        logLine('[Sim] Simulasi dihentikan dan semua pin dimatikan.', 'warn');
    });

    // Tombol Reset
    document.getElementById('btn-reset')?.addEventListener('click', () => {
        runner.stop();
        updateBuzzerAudio(false);
        canvas.loadCircuitJson(boot.initialCircuit || { components: [], wires: [] });
        editor.setValue(boot.initialCode || '');
        lastWarningsKey = '';
        refreshCircuitState({});
        if (isBlankCanvas) {
            try { localStorage.removeItem(DRAFT_KEY); } catch {}
        }
        logLine('[Sim] Kanvas dan kode dikembalikan ke kondisi awal.', 'info');
    });

    // Tombol Cek Rangkaian (Misi Belajar)
    document.getElementById('btn-check-mission')?.addEventListener('click', () => {
        const feedbackEl = document.getElementById('sim-mission-feedback');
        const rules = boot.expectedRules;
        if (!feedbackEl || !rules) return;

        const circuit = canvas.exportCircuitJson();
        const code = editor.getValue();
        const components = circuit.components || [];
        const wires = circuit.wires || [];
        const missing = [];

        const ledCount = components.filter((c) => c.type === 'led').length;
        const buttonCount = components.filter((c) => c.type === 'button').length;
        const resistorCount = components.filter((c) => c.type === 'resistor').length;

        if (rules.min_leds && ledCount < rules.min_leds) {
            missing.push(`Tambahkan minimal ${rules.min_leds} LED di kanvas (saat ini ${ledCount}).`);
        }
        if (rules.min_buttons && buttonCount < rules.min_buttons) {
            missing.push(`Tambahkan minimal ${rules.min_buttons} Push Button di kanvas.`);
        }
        if (rules.require_resistor && resistorCount < 1) {
            missing.push('Tambahkan resistor pembatas arus (220–330 Ω).');
        }

        if (Array.isArray(rules.required_pins)) {
            for (const pin of rules.required_pins) {
                const used = wires.some((w) => w.from?.pin === pin || w.to?.pin === pin);
                if (!used) {
                    missing.push(`Pin ${pin} belum tersambung kabel.`);
                }
            }
        }

        if (rules.require_gnd) {
            const hasGnd = wires.some(
                (w) => String(w.from?.pin || '').startsWith('GND') || String(w.to?.pin || '').startsWith('GND')
            );
            if (!hasGnd) {
                missing.push('Rangkaian belum terhubung ke pin GND.');
            }
        }

        if (Array.isArray(rules.require_code_tokens)) {
            for (const token of rules.require_code_tokens) {
                if (!code.includes(token)) {
                    missing.push(`Kode Python belum mengandung "${token}".`);
                }
            }
        }

        // Cek peringatan diagnostik langsung dari solver
        const evalResult = evaluateCircuit(circuit, runner.pinStates);
        for (const w of evalResult.warnings) {
            if (w.includes('terbalik') || w.includes('belum tersambung ke GND')) {
                missing.push(w);
            }
        }

        feedbackEl.classList.remove(
            'hidden',
            'border-emerald-500/40', 'bg-emerald-950/50', 'text-emerald-200',
            'border-amber-500/40', 'bg-amber-950/50', 'text-amber-200'
        );

        if (missing.length === 0) {
            feedbackEl.classList.add('border-emerald-500/40', 'bg-emerald-950/50', 'text-emerald-200');
            feedbackEl.textContent = '🎉 Mantap! Rangkaian & kode sudah memenuhi target misi ini. Coba tekan Jalankan (Run) untuk melihat hasilnya!';
            logLine('[Misi] ✓ Pemeriksaan rangkaian & kode lulus!', 'ok');
        } else {
            feedbackEl.classList.add('border-amber-500/40', 'bg-amber-950/50', 'text-amber-200');
            feedbackEl.textContent = 'Belum lengkap: ' + missing.join(' ');
            logLine(`[Misi] Petunjuk: ${missing.join(' | ')}`, 'warn');
        }
    });

    // Tombol Simpan & Bagikan
    document.getElementById('btn-save')?.addEventListener('click', async () => {
        const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const payload = {
            share_code: currentShareCode,
            title: titleInput?.value?.trim() || 'Proyek PicoSim',
            lesson_id: boot.lessonId || null,
            circuit_json: canvas.exportCircuitJson(),
            python_code: editor.getValue(),
        };

        try {
            const resp = await fetch('/api/projects', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify(payload),
            });

            if (!resp.ok) {
                throw new Error(`HTTP ${resp.status}`);
            }

            const data = await resp.json();
            currentShareCode = data.share_code;
            currentShareUrl = data.share_url;
            if (copyLinkBtn) {
                copyLinkBtn.classList.remove('hidden');
                copyLinkBtn.classList.add('inline-flex');
            }
            logLine(`[Simpan] Proyek tersimpan! Tautan berbagi: ${data.share_url}`, 'ok');
            if (window.history && data.share_url) {
                window.history.replaceState({}, '', data.share_url);
            }
        } catch (err) {
            logLine(`[Error] Gagal menyimpan proyek: ${err.message}`, 'error');
        }
    });

    logLine('PicoSim Lab siap! Tekan "Jalankan (Run)" untuk menjalankan kode Python.', 'ok');
});
