/**
 * Definisi akurat pinout Raspberry Pi Pico 40-pin sesuai SPEC.md.
 * Sisi kiri: atas -> bawah (pin fisik 1-20)
 * Sisi kanan: bawah -> atas (pin fisik 21-40)
 */

const PIN_DESCRIPTIONS = {
    GP: (name) => {
        if (['GP26', 'GP27', 'GP28'].includes(name)) {
            const idx = name === 'GP26' ? 0 : name === 'GP27' ? 1 : 2;
            return `${name} — Pin I/O Digital & ADC${idx} (Analog)`;
        }
        return `${name} — Pin I/O Digital (PWM)`;
    },
    GND: 'GND — Ground (0V / Kutub Negatif)',
    '3V3': '3V3 — Keluaran Daya 3.3V',
    '3V3_EN': '3V3_EN — Aktif/Nonaktif Regulator 3.3V',
    ADC_VREF: 'ADC_VREF — Tegangan Referensi ADC',
    VSYS: 'VSYS — Masukan Daya Sistem (1.8–5.5V)',
    VBUS: 'VBUS — Tegangan Daya USB 5V',
    RUN: 'RUN — Reset Papan (Aktif Low)',
};

export function describePin(label) {
    if (PIN_DESCRIPTIONS[label]) {
        return PIN_DESCRIPTIONS[label];
    }
    if (label.startsWith('GP')) {
        return PIN_DESCRIPTIONS.GP(label);
    }
    return label;
}

// Kiri: atas ke bawah (indeks 0..19 -> pin fisik 1..20)
const LEFT_LABELS = [
    'GP0', 'GP1', 'GND', 'GP2', 'GP3',
    'GP4', 'GP5', 'GND', 'GP6', 'GP7',
    'GP8', 'GP9', 'GND', 'GP10', 'GP11',
    'GP12', 'GP13', 'GND', 'GP14', 'GP15',
];

// Kanan: bawah ke atas (urutan pin fisik 21..40)
const RIGHT_LABELS_BOTTOM_TO_TOP = [
    'GP16', 'GP17', 'GND', 'GP18', 'GP19',
    'GP20', 'GP21', 'GND', 'GP22', 'RUN',
    'GP26', 'GP27', 'GND', 'GP28', 'ADC_VREF',
    '3V3', '3V3_EN', 'GND', 'VSYS', 'VBUS',
];

export const PICO_WIDTH = 156;
export const PICO_HEIGHT = 368;
export const PICO_PIN_START_Y = 38;
export const PICO_PIN_SPACING = 16;

export function buildPicoPins() {
    const pins = [];

    LEFT_LABELS.forEach((label, idx) => {
        const physical = idx + 1;
        const id = label === 'GND' ? `GND_${physical}` : label;
        pins.push({
            id,
            label,
            physical,
            side: 'left',
            x: 8,
            y: PICO_PIN_START_Y + idx * PICO_PIN_SPACING,
            desc: `${describePin(label)} (Pin ${physical})`,
        });
    });

    // Konversi urutan kanan (bawah -> atas) ke koordinat SVG (atas -> bawah)
    RIGHT_LABELS_BOTTOM_TO_TOP.forEach((label, idx) => {
        const physical = 21 + idx;
        const visualRow = 19 - idx;
        const id = label === 'GND' ? `GND_${physical}` : label;
        pins.push({
            id,
            label,
            physical,
            side: 'right',
            x: PICO_WIDTH - 8,
            y: PICO_PIN_START_Y + visualRow * PICO_PIN_SPACING,
            desc: `${describePin(label)} (Pin ${physical})`,
        });
    });

    return pins;
}

export const PICO_PINS = buildPicoPins();

/**
 * Mencari pin fisik Pico berdasarkan nama atau alias (mis. "GND" -> "GND_18").
 */
export function resolvePicoPinId(pinName) {
    if (!pinName) return null;
    const exact = PICO_PINS.find((p) => p.id === pinName);
    if (exact) return exact.id;
    if (pinName === 'GND') {
        // Default ke GND pin 18 (dekat GP14/GP15 agar rapi)
        return 'GND_18';
    }
    const byLabel = PICO_PINS.find((p) => p.label === pinName);
    return byLabel ? byLabel.id : pinName;
}
