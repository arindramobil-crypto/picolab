/**
 * Editor Python ringan dengan penomoran baris & syntax highlighting sederhana.
 * Tidak membutuhkan library berat agar cepat dimuat oleh pemula.
 */

const KEYWORDS = new Set([
    'from', 'import', 'as', 'def', 'return', 'if', 'elif', 'else',
    'for', 'while', 'in', 'and', 'or', 'not', 'True', 'False', 'None',
    'break', 'continue', 'pass', 'try', 'except', 'finally', 'class',
]);

function escapeHtml(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function highlightPythonLine(line) {
    const tokens = [];
    let i = 0;

    while (i < line.length) {
        const ch = line[i];

        // Komentar
        if (ch === '#') {
            tokens.push(`<span class="text-slate-500 italic">${escapeHtml(line.slice(i))}</span>`);
            break;
        }

        // String kutip tunggal atau ganda
        if (ch === '"' || ch === "'") {
            let j = i + 1;
            while (j < line.length && line[j] !== ch) {
                if (line[j] === '\\') j += 1;
                j += 1;
            }
            const str = line.slice(i, j + 1);
            tokens.push(`<span class="text-emerald-400">${escapeHtml(str)}</span>`);
            i = j + 1;
            continue;
        }

        // Angka
        if (/[0-9]/.test(ch)) {
            let j = i + 1;
            while (j < line.length && /[0-9.]/.test(line[j])) j += 1;
            tokens.push(`<span class="text-amber-300">${escapeHtml(line.slice(i, j))}</span>`);
            i = j;
            continue;
        }

        // Identifier / keyword
        if (/[A-Za-z_]/.test(ch)) {
            let j = i + 1;
            while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j += 1;
            const word = line.slice(i, j);
            if (KEYWORDS.has(word)) {
                tokens.push(`<span class="text-sky-400 font-semibold">${word}</span>`);
            } else if (word === 'print' || word === 'Pin' || word === 'PWM' || word === 'ADC' || word === 'range' || word === 'sleep' || word === 'sleep_ms') {
                tokens.push(`<span class="text-violet-300">${word}</span>`);
            } else {
                tokens.push(escapeHtml(word));
            }
            i = j;
            continue;
        }

        tokens.push(escapeHtml(ch));
        i += 1;
    }

    return tokens.join('');
}

export function createPythonEditor(container, initialCode = '', onChange = null) {
    container.innerHTML = `
        <div class="relative flex h-full w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950 font-mono text-[13px] leading-6">
            <div data-role="gutter" class="select-none overflow-hidden border-r border-slate-800 bg-slate-900/90 px-3 py-3 text-right text-slate-500"></div>
            <div class="relative flex-1 overflow-hidden">
                <pre data-role="highlight" aria-hidden="true" class="pointer-events-none m-0 h-full w-full overflow-hidden whitespace-pre p-3 text-slate-100"></pre>
                <textarea
                    data-role="input"
                    spellcheck="false"
                    autocomplete="off"
                    autocorrect="off"
                    autocapitalize="off"
                    class="absolute inset-0 m-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-3 text-transparent caret-sky-400 outline-none selection:bg-sky-500/30"
                ></textarea>
            </div>
        </div>
    `;

    const gutter = container.querySelector('[data-role="gutter"]');
    const highlight = container.querySelector('[data-role="highlight"]');
    const textarea = container.querySelector('[data-role="input"]');

    const syncView = () => {
        const value = textarea.value;
        const lines = value.split('\n');
        gutter.innerHTML = lines.map((_, idx) => `<div>${idx + 1}</div>`).join('');
        highlight.innerHTML = lines.map(highlightPythonLine).join('\n') + '\n';
        gutter.scrollTop = textarea.scrollTop;
        highlight.scrollTop = textarea.scrollTop;
        highlight.scrollLeft = textarea.scrollLeft;
    };

    textarea.value = initialCode;
    syncView();

    textarea.addEventListener('input', () => {
        syncView();
        if (typeof onChange === 'function') {
            onChange(textarea.value);
        }
    });
    textarea.addEventListener('scroll', () => {
        gutter.scrollTop = textarea.scrollTop;
        highlight.scrollTop = textarea.scrollTop;
        highlight.scrollLeft = textarea.scrollLeft;
    });

    // Dukungan tombol Tab -> 4 spasi
    textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            textarea.value = textarea.value.slice(0, start) + '    ' + textarea.value.slice(end);
            textarea.selectionStart = textarea.selectionEnd = start + 4;
            syncView();
            if (typeof onChange === 'function') {
                onChange(textarea.value);
            }
        }
    });

    return {
        getValue: () => textarea.value,
        setValue: (code) => {
            textarea.value = code || '';
            syncView();
        },
        focus: () => textarea.focus(),
    };
}
