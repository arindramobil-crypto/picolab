import { PICO_HEIGHT, PICO_PINS, PICO_WIDTH, resolvePicoPinId } from './pinout.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export const WIRE_COLORS = [
    { name: 'Merah', hex: '#ef4444' },
    { name: 'Hitam', hex: '#1e293b' },
    { name: 'Kuning', hex: '#eab308' },
    { name: 'Hijau', hex: '#22c55e' },
    { name: 'Biru', hex: '#3b82f6' },
];

export const LED_COLORS = {
    red: { body: '#ef4444', glow: 'rgba(239,68,68,0.65)', label: 'Merah' },
    yellow: { body: '#eab308', glow: 'rgba(234,179,8,0.65)', label: 'Kuning' },
    green: { body: '#22c55e', glow: 'rgba(34,197,94,0.65)', label: 'Hijau' },
    blue: { body: '#3b82f6', glow: 'rgba(59,130,246,0.65)', label: 'Biru' },
};

const RESISTOR_BANDS = {
    220: ['#ef4444', '#ef4444', '#92400e'],
    330: ['#f97316', '#f97316', '#92400e'],
    1000: ['#92400e', '#0f172a', '#ef4444'],
};

function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
    }
    return el;
}

/**
 * Mengembalikan daftar pin relatif terhadap titik (x, y) komponen.
 */
function getComponentPins(comp) {
    switch (comp.type) {
        case 'pico':
            return PICO_PINS;
        case 'led':
            return [
                { id: 'A', label: 'A (+)', x: 18, y: 66, desc: 'Anoda (+) — Kaki panjang LED' },
                { id: 'C', label: 'C (-)', x: 42, y: 66, desc: 'Katoda (-) — Kaki pendek ke GND' },
            ];
        case 'resistor':
            return [
                { id: '1', label: '1', x: 6, y: 24, desc: 'Kaki Resistor 1' },
                { id: '2', label: '2', x: 84, y: 24, desc: 'Kaki Resistor 2' },
            ];
        case 'button':
            return [
                { id: '1', label: '1', x: 6, y: 28, desc: 'Kaki Tombol 1' },
                { id: '2', label: '2', x: 62, y: 28, desc: 'Kaki Tombol 2' },
            ];
        case 'buzzer':
            return [
                { id: '+', label: '+', x: 20, y: 60, desc: 'Pin Positif (+) Buzzer' },
                { id: '-', label: '-', x: 44, y: 60, desc: 'Pin Negatif (-) ke GND' },
            ];
        default:
            return [];
    }
}

export class PicoCanvas {
    constructor({ svg, tooltipEl, inspectorEl, onChange, onLog }) {
        this.svg = svg;
        this.tooltipEl = tooltipEl;
        this.inspectorEl = inspectorEl;
        this.onChange = onChange || (() => {});
        this.onLog = onLog || (() => {});

        this.components = [];
        this.wires = [];
        this.litLeds = new Map(); // componentId -> brightness (0..1)
        this.activeBuzzers = new Set();
        this.idCounter = 10;

        // State tampilan zoom & pan (auto-zoom pas untuk layar HP)
        const vw = window.innerWidth || 1280;
        this.zoom = vw < 480 ? 0.78 : (vw < 768 ? 0.85 : 1);
        this.panX = vw < 480 ? -8 : 0;
        this.panY = vw < 480 ? 4 : 0;

        // State interaksi
        this.dragging = null;
        this.pendingPin = null; // { componentId, pin }
        this.selectedWireId = null;
        this.selectedComponentId = null;
        this.pointerPos = { x: 0, y: 0 };

        this.setupLayers();
        this.bindEvents();
        this.render();
    }

    setupLayers() {
        this.svg.innerHTML = '';

        const defs = svgEl('defs');
        const pattern = svgEl('pattern', {
            id: 'picosim-grid',
            width: 24,
            height: 24,
            patternUnits: 'userSpaceOnUse',
        });
        pattern.appendChild(svgEl('circle', {
            cx: 1,
            cy: 1,
            r: 1,
            fill: 'rgba(148, 163, 184, 0.25)',
        }));
        defs.appendChild(pattern);
        this.svg.appendChild(defs);

        // Latar grid
        this.svg.appendChild(svgEl('rect', {
            x: 0,
            y: 0,
            width: '100%',
            height: '100%',
            fill: 'url(#picosim-grid)',
            class: 'canvas-bg',
        }));

        this.viewport = svgEl('g', { id: 'picosim-viewport' });
        this.wiresLayer = svgEl('g', { id: 'picosim-wires' });
        this.previewLayer = svgEl('g', { id: 'picosim-preview' });
        this.componentsLayer = svgEl('g', { id: 'picosim-components' });

        this.viewport.appendChild(this.componentsLayer);
        this.viewport.appendChild(this.wiresLayer);
        this.viewport.appendChild(this.previewLayer);
        this.svg.appendChild(this.viewport);
    }

    bindEvents() {
        this.svg.addEventListener('pointermove', (e) => this.handlePointerMove(e));
        window.addEventListener('pointerup', () => this.handlePointerUp());
        this.svg.addEventListener('click', (e) => {
            if (e.target === this.svg || e.target.classList.contains('canvas-bg')) {
                this.clearSelection();
            }
        });

        this.svg.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.1 : -0.1;
            this.setZoom(this.zoom + delta);
        }, { passive: false });

        window.addEventListener('keydown', (e) => {
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                return;
            }
            if (e.key === 'Escape') {
                if (this.pendingPin) {
                    this.pendingPin = null;
                    this.previewLayer.innerHTML = '';
                    this.render();
                    this.onLog('Pemasangan kabel dibatalkan.');
                } else {
                    this.clearSelection();
                }
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                if (this.selectedWireId) {
                    this.deleteWire(this.selectedWireId);
                } else if (this.selectedComponentId) {
                    const comp = this.components.find((c) => c.id === this.selectedComponentId);
                    if (comp && comp.type !== 'pico') {
                        this.deleteComponent(comp.id);
                    }
                }
            }
        });
    }

    clientToWorld(clientX, clientY) {
        const rect = this.svg.getBoundingClientRect();
        return {
            x: (clientX - rect.left - this.panX) / this.zoom,
            y: (clientY - rect.top - this.panY) / this.zoom,
        };
    }

    setZoom(nextZoom) {
        this.zoom = Math.max(0.55, Math.min(2.0, Math.round(nextZoom * 100) / 100));
        this.updateViewportTransform();
    }

    zoomIn() {
        this.setZoom(this.zoom + 0.15);
    }

    zoomOut() {
        this.setZoom(this.zoom - 0.15);
    }

    resetView() {
        const vw = window.innerWidth || 1280;
        this.zoom = vw < 480 ? 0.78 : (vw < 768 ? 0.85 : 1);
        this.panX = vw < 480 ? -8 : 0;
        this.panY = vw < 480 ? 4 : 0;
        this.updateViewportTransform();
    }

    updateViewportTransform() {
        this.viewport.setAttribute(
            'transform',
            `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`
        );
    }

    nextId(prefix) {
        this.idCounter += 1;
        return `${prefix}-${Date.now().toString(36).slice(-4)}-${this.idCounter}`;
    }

    addComponent(type, props = {}) {
        const offset = (this.components.length % 6) * 24;
        const defaults = {
            led: { x: 430 + offset, y: 180 + offset, props: { color: props.color || 'red' } },
            resistor: { x: 340 + offset, y: 260 + offset, props: { ohms: Number(props.ohms || 220) } },
            button: { x: 420 + offset, y: 310 + offset, props: { pressed: false } },
            buzzer: { x: 480 + offset, y: 140 + offset, props: { freq: 1000 } },
        };

        const cfg = defaults[type];
        if (!cfg) return null;

        const comp = {
            id: this.nextId(type),
            type,
            x: cfg.x,
            y: cfg.y,
            props: cfg.props,
        };
        this.components.push(comp);
        this.selectedComponentId = comp.id;
        this.selectedWireId = null;
        this.render();
        this.onChange();
        return comp;
    }

    deleteComponent(componentId) {
        const target = this.components.find((c) => c.id === componentId);
        if (!target || target.type === 'pico') return;

        this.components = this.components.filter((c) => c.id !== componentId);
        this.wires = this.wires.filter(
            (w) => w.from.componentId !== componentId && w.to.componentId !== componentId
        );
        if (this.selectedComponentId === componentId) {
            this.selectedComponentId = null;
        }
        this.render();
        this.onChange();
    }

    deleteWire(wireId) {
        this.wires = this.wires.filter((w) => w.id !== wireId);
        if (this.selectedWireId === wireId) {
            this.selectedWireId = null;
        }
        this.render();
        this.onChange();
    }

    setWireColor(wireId, color) {
        const wire = this.wires.find((w) => w.id === wireId);
        if (!wire) return;
        wire.color = color;
        this.render();
        this.onChange();
    }

    clearSelection() {
        this.selectedComponentId = null;
        this.selectedWireId = null;
        this.pendingPin = null;
        this.previewLayer.innerHTML = '';
        this.render();
    }

    setLedLit(componentId, isLit, brightness = 1) {
        if (isLit) {
            this.litLeds.set(componentId, Math.max(0.15, Math.min(1, Number(brightness))));
        } else {
            this.litLeds.delete(componentId);
        }
        this.render();
    }

    applySolverResult(result) {
        this.litLeds.clear();
        if (result.onboardLed) {
            this.litLeds.set('onboard', 1);
        }
        for (const [id, info] of Object.entries(result.leds || {})) {
            if (info.lit) {
                this.litLeds.set(id, info.brightness ?? 1);
            }
        }
        this.activeBuzzers.clear();
        for (const [id, info] of Object.entries(result.buzzers || {})) {
            if (info.active) {
                this.activeBuzzers.add(id);
            }
        }
        this.render();
    }

    setBuzzerActive(componentId, isActive) {
        if (isActive) {
            this.activeBuzzers.add(componentId);
        } else {
            this.activeBuzzers.delete(componentId);
        }
        this.render();
    }

    getPinWorldPos(componentId, pinId) {
        const comp = this.components.find((c) => c.id === componentId);
        if (!comp) return null;
        const pins = getComponentPins(comp);
        const resolvedId = comp.type === 'pico' ? resolvePicoPinId(pinId) : pinId;
        const pin = pins.find((p) => p.id === resolvedId);
        if (!pin) return null;
        return { x: comp.x + pin.x, y: comp.y + pin.y };
    }

    buildBezierPath(p1, p2) {
        const dx = Math.abs(p2.x - p1.x);
        const curve = Math.max(36, dx * 0.45);
        return `M ${p1.x} ${p1.y} C ${p1.x + (p2.x >= p1.x ? curve : -curve)} ${p1.y}, ${p2.x - (p2.x >= p1.x ? curve : -curve)} ${p2.y}, ${p2.x} ${p2.y}`;
    }

    handlePinClick(e, componentId, pinId) {
        e.stopPropagation();

        if (!this.pendingPin) {
            this.pendingPin = { componentId, pin: pinId };
            this.selectedWireId = null;
            this.selectedComponentId = null;
            this.render();
            return;
        }

        // Batal jika klik pin yang sama
        if (this.pendingPin.componentId === componentId && this.pendingPin.pin === pinId) {
            this.pendingPin = null;
            this.previewLayer.innerHTML = '';
            this.render();
            return;
        }

        // Hindari duplikasi kabel identik
        const duplicate = this.wires.some((w) =>
            (w.from.componentId === this.pendingPin.componentId &&
                w.from.pin === this.pendingPin.pin &&
                w.to.componentId === componentId &&
                w.to.pin === pinId) ||
            (w.to.componentId === this.pendingPin.componentId &&
                w.to.pin === this.pendingPin.pin &&
                w.from.componentId === componentId &&
                w.from.pin === pinId)
        );

        if (!duplicate) {
            const color = WIRE_COLORS[this.wires.length % WIRE_COLORS.length].hex;
            this.wires.push({
                id: this.nextId('wire'),
                from: { ...this.pendingPin },
                to: { componentId, pin: pinId },
                color,
            });
            this.onChange();
        }

        this.pendingPin = null;
        this.previewLayer.innerHTML = '';
        this.render();
    }

    handlePointerMove(e) {
        const pt = this.clientToWorld(e.clientX, e.clientY);
        this.pointerPos = pt;

        if (this.dragging) {
            const comp = this.components.find((c) => c.id === this.dragging.componentId);
            if (comp) {
                comp.x = Math.round(pt.x - this.dragging.offsetX);
                comp.y = Math.round(pt.y - this.dragging.offsetY);
                this.render();
            }
            return;
        }

        if (this.pendingPin) {
            const start = this.getPinWorldPos(this.pendingPin.componentId, this.pendingPin.pin);
            if (start) {
                this.previewLayer.innerHTML = '';
                this.previewLayer.appendChild(svgEl('path', {
                    d: this.buildBezierPath(start, pt),
                    fill: 'none',
                    stroke: '#38bdf8',
                    'stroke-width': 3,
                    'stroke-dasharray': '6 4',
                    'pointer-events': 'none',
                }));
            }
        }
    }

    handlePointerUp() {
        if (this.dragging) {
            this.dragging = null;
            this.onChange();
        }
    }

    showTooltip(e, text) {
        if (!this.tooltipEl) return;
        const rect = this.svg.parentElement.getBoundingClientRect();
        this.tooltipEl.textContent = text;
        this.tooltipEl.style.left = `${Math.min(e.clientX - rect.left + 12, rect.width - 210)}px`;
        this.tooltipEl.style.top = `${Math.max(e.clientY - rect.top - 32, 8)}px`;
        this.tooltipEl.classList.remove('hidden');
    }

    hideTooltip() {
        if (this.tooltipEl) {
            this.tooltipEl.classList.add('hidden');
        }
    }

    render() {
        this.updateViewportTransform();
        this.renderComponents();
        this.renderWires();
        this.renderInspector();
    }

    renderWires() {
        this.wiresLayer.innerHTML = '';

        for (const wire of this.wires) {
            const p1 = this.getPinWorldPos(wire.from.componentId, wire.from.pin);
            const p2 = this.getPinWorldPos(wire.to.componentId, wire.to.pin);
            if (!p1 || !p2) continue;

            const pathD = this.buildBezierPath(p1, p2);
            const isSelected = wire.id === this.selectedWireId;

            if (isSelected) {
                this.wiresLayer.appendChild(svgEl('path', {
                    d: pathD,
                    fill: 'none',
                    stroke: '#38bdf8',
                    'stroke-width': 8,
                    'stroke-linecap': 'round',
                    opacity: 0.45,
                }));
            }

            // Garis utama kabel
            const line = svgEl('path', {
                d: pathD,
                fill: 'none',
                stroke: wire.color || '#ef4444',
                'stroke-width': 3.5,
                'stroke-linecap': 'round',
                class: 'cursor-pointer',
            });

            // Hitbox transparan agar kabel mudah diklik
            const hit = svgEl('path', {
                d: pathD,
                fill: 'none',
                stroke: 'transparent',
                'stroke-width': 14,
                class: 'cursor-pointer',
            });

            const onSelect = (e) => {
                e.stopPropagation();
                this.selectedWireId = wire.id;
                this.selectedComponentId = null;
                this.pendingPin = null;
                this.previewLayer.innerHTML = '';
                this.render();
            };
            line.addEventListener('click', onSelect);
            hit.addEventListener('click', onSelect);

            this.wiresLayer.appendChild(line);
            this.wiresLayer.appendChild(hit);
        }
    }

    renderComponents() {
        this.componentsLayer.innerHTML = '';

        for (const comp of this.components) {
            const g = svgEl('g', {
                transform: `translate(${comp.x}, ${comp.y})`,
                class: 'cursor-grab active:cursor-grabbing',
            });

            g.addEventListener('pointerdown', (e) => {
                if (e.target.dataset.role === 'pin') return;
                e.stopPropagation();
                const pt = this.clientToWorld(e.clientX, e.clientY);
                this.dragging = {
                    componentId: comp.id,
                    offsetX: pt.x - comp.x,
                    offsetY: pt.y - comp.y,
                };
                this.selectedComponentId = comp.id;
                this.selectedWireId = null;
                this.renderInspector();
            });

            const isSelected = comp.id === this.selectedComponentId;

            if (comp.type === 'pico') {
                this.drawPico(g, comp, isSelected);
            } else if (comp.type === 'led') {
                this.drawLed(g, comp, isSelected);
            } else if (comp.type === 'resistor') {
                this.drawResistor(g, comp, isSelected);
            } else if (comp.type === 'button') {
                this.drawButton(g, comp, isSelected);
            } else if (comp.type === 'buzzer') {
                this.drawBuzzer(g, comp, isSelected);
            }

            // Render seluruh pad pin komponen
            const pins = getComponentPins(comp);
            for (const pin of pins) {
                const isPending =
                    this.pendingPin &&
                    this.pendingPin.componentId === comp.id &&
                    this.pendingPin.pin === pin.id;

                const pad = svgEl('circle', {
                    cx: pin.x,
                    cy: pin.y,
                    r: comp.type === 'pico' ? 4.8 : 5.5,
                    fill: isPending ? '#38bdf8' : (pin.label === 'GND' ? '#334155' : '#fbbf24'),
                    stroke: isPending ? '#e0f2fe' : '#0f172a',
                    'stroke-width': isPending ? 2.5 : 1.5,
                    'data-role': 'pin',
                    class: 'cursor-crosshair transition-transform',
                });

                pad.addEventListener('click', (e) => this.handlePinClick(e, comp.id, pin.id));
                pad.addEventListener('pointerenter', (e) => this.showTooltip(e, pin.desc));
                pad.addEventListener('pointermove', (e) => this.showTooltip(e, pin.desc));
                pad.addEventListener('pointerleave', () => this.hideTooltip());

                g.appendChild(pad);
            }

            this.componentsLayer.appendChild(g);
        }
    }

    drawPico(g, comp, isSelected) {
        // PCB hijau khas Raspberry Pi Pico
        g.appendChild(svgEl('rect', {
            x: 0,
            y: 0,
            width: PICO_WIDTH,
            height: PICO_HEIGHT,
            rx: 10,
            fill: '#0f766e',
            stroke: isSelected ? '#38bdf8' : '#115e59',
            'stroke-width': isSelected ? 3 : 2,
        }));

        // Port micro-USB di bagian atas
        g.appendChild(svgEl('rect', {
            x: PICO_WIDTH / 2 - 22,
            y: -6,
            width: 44,
            height: 24,
            rx: 3,
            fill: '#94a3b8',
            stroke: '#475569',
            'stroke-width': 1.5,
        }));
        const usbTxt = svgEl('text', {
            x: PICO_WIDTH / 2,
            y: 10,
            'text-anchor': 'middle',
            fill: '#0f172a',
            'font-size': 7,
            'font-weight': 700,
        });
        usbTxt.textContent = 'USB';
        g.appendChild(usbTxt);

        // LED onboard (GP25)
        g.appendChild(svgEl('rect', {
            x: 34,
            y: 26,
            width: 10,
            height: 6,
            rx: 1.5,
            fill: this.litLeds.has('onboard') ? '#4ade80' : '#334155',
            stroke: '#0f172a',
            'stroke-width': 1,
        }));

        // Tombol BOOTSEL putih
        g.appendChild(svgEl('rect', {
            x: PICO_WIDTH / 2 - 14,
            y: 50,
            width: 28,
            height: 18,
            rx: 3,
            fill: '#f8fafc',
            stroke: '#64748b',
            'stroke-width': 1.2,
        }));
        const bootTxt = svgEl('text', {
            x: PICO_WIDTH / 2,
            y: 78,
            'text-anchor': 'middle',
            fill: '#ccfbf1',
            'font-size': 7,
            'font-weight': 600,
        });
        bootTxt.textContent = 'BOOTSEL';
        g.appendChild(bootTxt);

        // Chip RP2040 di tengah papan
        g.appendChild(svgEl('rect', {
            x: PICO_WIDTH / 2 - 22,
            y: 150,
            width: 44,
            height: 44,
            rx: 4,
            fill: '#1e293b',
            stroke: '#0f172a',
            'stroke-width': 1.5,
        }));
        const chipTxt = svgEl('text', {
            x: PICO_WIDTH / 2,
            y: 175,
            'text-anchor': 'middle',
            fill: '#cbd5e1',
            'font-size': 7.5,
            'font-weight': 700,
        });
        chipTxt.textContent = 'RP2040';
        g.appendChild(chipTxt);

        // Label papan
        const title = svgEl('text', {
            x: PICO_WIDTH / 2,
            y: 230,
            'text-anchor': 'middle',
            fill: '#ecfdf5',
            'font-size': 8.5,
            'font-weight': 700,
        });
        title.textContent = 'Raspberry Pi Pico';
        g.appendChild(title);

        // Label teks untuk seluruh 40 pin
        for (const pin of PICO_PINS) {
            const label = svgEl('text', {
                x: pin.side === 'left' ? 18 : PICO_WIDTH - 18,
                y: pin.y + 3,
                'text-anchor': pin.side === 'left' ? 'start' : 'end',
                fill: pin.label === 'GND' ? '#cbd5e1' : (pin.label === '3V3' || pin.label === 'VBUS' || pin.label === 'VSYS' ? '#fde68a' : '#f0fdfa'),
                'font-size': 7.2,
                'font-family': 'ui-monospace, monospace',
                'font-weight': 600,
                'pointer-events': 'none',
            });
            label.textContent = pin.label;
            g.appendChild(label);
        }
    }

    drawLed(g, comp, isSelected) {
        const colorKey = comp.props?.color || 'red';
        const palette = LED_COLORS[colorKey] || LED_COLORS.red;
        const isLit = this.litLeds.has(comp.id);
        const brightness = this.litLeds.get(comp.id) ?? 0;

        if (isSelected) {
            g.appendChild(svgEl('rect', {
                x: 2, y: 2, width: 56, height: 70, rx: 10,
                fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, 'stroke-dasharray': '4 3',
            }));
        }

        // Kaki LED
        g.appendChild(svgEl('line', { x1: 18, y1: 42, x2: 18, y2: 66, stroke: '#94a3b8', 'stroke-width': 3 }));
        g.appendChild(svgEl('line', { x1: 42, y1: 42, x2: 42, y2: 66, stroke: '#94a3b8', 'stroke-width': 3 }));

        // Efek cahaya saat menyala (mengikuti tingkat brightness dari resistor seri)
        if (isLit) {
            g.appendChild(svgEl('circle', {
                cx: 30,
                cy: 28,
                r: 20 + brightness * 12,
                fill: palette.glow,
                opacity: (0.25 + brightness * 0.75).toFixed(2),
            }));
        }

        // Kubah LED
        g.appendChild(svgEl('path', {
            d: 'M 14 42 L 14 26 A 16 16 0 0 1 46 26 L 46 42 Z',
            fill: isLit ? palette.body : '#334155',
            opacity: isLit ? (0.45 + brightness * 0.55).toFixed(2) : 1,
            stroke: palette.body,
            'stroke-width': 2.5,
        }));
        g.appendChild(svgEl('rect', {
            x: 11, y: 40, width: 38, height: 7, rx: 2,
            fill: palette.body,
            opacity: isLit ? 1 : 0.65,
        }));

        const txt = svgEl('text', {
            x: 30, y: 80, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'pointer-events': 'none',
        });
        txt.textContent = 'LED';
        g.appendChild(txt);
    }

    drawResistor(g, comp, isSelected) {
        const ohms = Number(comp.props?.ohms || 220);
        const bands = RESISTOR_BANDS[ohms] || RESISTOR_BANDS[220];

        if (isSelected) {
            g.appendChild(svgEl('rect', {
                x: 0, y: 2, width: 90, height: 44, rx: 8,
                fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, 'stroke-dasharray': '4 3',
            }));
        }

        // Kaki kawat
        g.appendChild(svgEl('line', { x1: 6, y1: 24, x2: 84, y2: 24, stroke: '#94a3b8', 'stroke-width': 3 }));

        // Badan resistor
        g.appendChild(svgEl('rect', {
            x: 20, y: 12, width: 50, height: 24, rx: 8,
            fill: '#e7d3b0', stroke: '#a18862', 'stroke-width': 1.5,
        }));

        // Gelang warna resistor
        bands.forEach((hex, idx) => {
            g.appendChild(svgEl('rect', {
                x: 30 + idx * 10, y: 12.5, width: 5, height: 23, fill: hex,
            }));
        });
        g.appendChild(svgEl('rect', { x: 60, y: 12.5, width: 4, height: 23, fill: '#d97706' }));

        const txt = svgEl('text', {
            x: 45, y: 50, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'pointer-events': 'none',
        });
        txt.textContent = `${ohms} Ω`;
        g.appendChild(txt);
    }

    drawButton(g, comp, isSelected) {
        if (isSelected) {
            g.appendChild(svgEl('rect', {
                x: 0, y: 0, width: 68, height: 56, rx: 8,
                fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, 'stroke-dasharray': '4 3',
            }));
        }

        g.appendChild(svgEl('line', { x1: 6, y1: 28, x2: 62, y2: 28, stroke: '#94a3b8', 'stroke-width': 3 }));
        g.appendChild(svgEl('rect', {
            x: 14, y: 8, width: 40, height: 40, rx: 6,
            fill: '#1e293b', stroke: '#64748b', 'stroke-width': 2,
        }));

        const cap = svgEl('circle', {
            cx: 34, cy: 28, r: 11,
            fill: comp.props?.pressed ? '#38bdf8' : '#e2e8f0',
            stroke: '#475569',
            'stroke-width': 2,
            class: 'cursor-pointer',
        });
        cap.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            comp.props = { ...comp.props, pressed: true };
            this.render();
            this.onChange();
        });
        cap.addEventListener('pointerup', (e) => {
            e.stopPropagation();
            comp.props = { ...comp.props, pressed: false };
            this.render();
            this.onChange();
        });
        g.appendChild(cap);

        const txt = svgEl('text', {
            x: 34, y: 64, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'pointer-events': 'none',
        });
        txt.textContent = 'BTN';
        g.appendChild(txt);
    }

    drawBuzzer(g, comp, isSelected) {
        const active = this.activeBuzzers.has(comp.id);

        if (isSelected) {
            g.appendChild(svgEl('rect', {
                x: 2, y: 2, width: 60, height: 64, rx: 10,
                fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, 'stroke-dasharray': '4 3',
            }));
        }

        g.appendChild(svgEl('line', { x1: 20, y1: 42, x2: 20, y2: 60, stroke: '#94a3b8', 'stroke-width': 3 }));
        g.appendChild(svgEl('line', { x1: 44, y1: 42, x2: 44, y2: 60, stroke: '#94a3b8', 'stroke-width': 3 }));

        if (active) {
            g.appendChild(svgEl('circle', { cx: 32, cy: 28, r: 28, fill: 'rgba(251,191,36,0.35)' }));
        }

        g.appendChild(svgEl('circle', {
            cx: 32, cy: 28, r: 20,
            fill: '#0f172a', stroke: active ? '#fbbf24' : '#475569', 'stroke-width': 2.5,
        }));
        g.appendChild(svgEl('circle', { cx: 32, cy: 28, r: 6, fill: '#334155' }));

        const txt = svgEl('text', {
            x: 32, y: 74, 'text-anchor': 'middle', fill: '#cbd5e1', 'font-size': 8.5, 'pointer-events': 'none',
        });
        txt.textContent = 'BUZZER';
        g.appendChild(txt);
    }

    renderInspector() {
        if (!this.inspectorEl) return;

        if (this.selectedWireId) {
            const wire = this.wires.find((w) => w.id === this.selectedWireId);
            if (!wire) {
                this.inspectorEl.classList.add('hidden');
                return;
            }
            const swatches = WIRE_COLORS.map((c) => `
                <button type="button" data-wire-color="${c.hex}" title="${c.name}"
                    class="size-5 rounded-full border ${wire.color === c.hex ? 'ring-2 ring-sky-400 border-white' : 'border-slate-500'} cursor-pointer"
                    style="background:${c.hex}"></button>
            `).join('');

            this.inspectorEl.innerHTML = `
                <span class="text-xs font-medium text-slate-300">Kabel:</span>
                <div class="flex items-center gap-1.5">${swatches}</div>
                <button type="button" data-action="delete-wire"
                    class="ml-2 rounded bg-rose-600 px-2 py-1 text-xs font-medium text-white hover:bg-rose-500 cursor-pointer">
                    Hapus
                </button>
            `;
            this.inspectorEl.classList.remove('hidden');

            this.inspectorEl.querySelectorAll('[data-wire-color]').forEach((btn) => {
                btn.addEventListener('click', () => this.setWireColor(wire.id, btn.dataset.wireColor));
            });
            this.inspectorEl.querySelector('[data-action="delete-wire"]')?.addEventListener('click', () => {
                this.deleteWire(wire.id);
            });
            return;
        }

        if (this.selectedComponentId) {
            const comp = this.components.find((c) => c.id === this.selectedComponentId);
            if (!comp || comp.type === 'pico') {
                this.inspectorEl.classList.add('hidden');
                return;
            }

            let controls = '';
            if (comp.type === 'led') {
                controls = Object.entries(LED_COLORS).map(([key, info]) => `
                    <button type="button" data-led-color="${key}"
                        class="rounded px-2 py-0.5 text-xs font-medium cursor-pointer border ${comp.props?.color === key ? 'border-sky-400 bg-slate-700 text-white' : 'border-slate-600 bg-slate-800 text-slate-300'}">
                        ${info.label}
                    </button>
                `).join('');
            } else if (comp.type === 'resistor') {
                controls = [220, 330, 1000].map((val) => `
                    <button type="button" data-res-ohms="${val}"
                        class="rounded px-2 py-0.5 text-xs font-medium cursor-pointer border ${Number(comp.props?.ohms) === val ? 'border-sky-400 bg-slate-700 text-white' : 'border-slate-600 bg-slate-800 text-slate-300'}">
                        ${val} Ω
                    </button>
                `).join('');
            } else {
                controls = `<span class="text-xs text-slate-300 uppercase">${comp.type}</span>`;
            }

            this.inspectorEl.innerHTML = `
                <div class="flex items-center gap-1.5">${controls}</div>
                <button type="button" data-action="delete-comp"
                    class="ml-2 rounded bg-rose-600 px-2 py-1 text-xs font-medium text-white hover:bg-rose-500 cursor-pointer">
                    Hapus
                </button>
            `;
            this.inspectorEl.classList.remove('hidden');

            this.inspectorEl.querySelectorAll('[data-led-color]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    comp.props = { ...comp.props, color: btn.dataset.ledColor };
                    this.render();
                    this.onChange();
                });
            });
            this.inspectorEl.querySelectorAll('[data-res-ohms]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    comp.props = { ...comp.props, ohms: Number(btn.dataset.resOhms) };
                    this.render();
                    this.onChange();
                });
            });
            this.inspectorEl.querySelector('[data-action="delete-comp"]')?.addEventListener('click', () => {
                this.deleteComponent(comp.id);
            });
            return;
        }

        this.inspectorEl.classList.add('hidden');
    }

    /**
     * Mengekspor state rangkaian saat ini ke format circuit_json sesuai SPEC.md.
     */
    exportCircuitJson() {
        return {
            components: this.components.map((c) => ({
                id: c.id,
                type: c.type,
                x: Math.round(c.x),
                y: Math.round(c.y),
                props: { ...(c.props || {}) },
            })),
            wires: this.wires.map((w) => ({
                id: w.id,
                from: { ...w.from },
                to: { ...w.to },
                color: w.color,
            })),
        };
    }

    /**
     * Memuat rangkaian dari format circuit_json ke dalam kanvas SVG.
     */
    loadCircuitJson(data) {
        const parsed = typeof data === 'string' ? JSON.parse(data) : (data || {});
        const comps = Array.isArray(parsed.components) ? parsed.components : [];
        const wires = Array.isArray(parsed.wires) ? parsed.wires : [];

        this.components = comps.map((c) => ({
            id: c.id,
            type: c.type,
            x: Number(c.x || 0),
            y: Number(c.y || 0),
            props: { ...(c.props || {}) },
        }));

        // Pastikan papan Pico selalu ada di kanvas
        if (!this.components.some((c) => c.type === 'pico')) {
            this.components.unshift({
                id: 'pico-1',
                type: 'pico',
                x: 110,
                y: 50,
                props: {},
            });
        }

        this.wires = wires.map((w) => ({
            id: w.id || this.nextId('wire'),
            from: { ...w.from },
            to: { ...w.to },
            color: w.color || '#ef4444',
        }));

        this.selectedComponentId = null;
        this.selectedWireId = null;
        this.pendingPin = null;
        this.previewLayer.innerHTML = '';
        this.render();
    }
}
