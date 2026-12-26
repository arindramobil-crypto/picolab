/**
 * Netlist BFS Circuit Solver untuk PicoSim Lab.
 * Menganalisis koneksi kabel, resistor seri, Push Button, LED, dan Buzzer.
 */

function nodeKey(componentId, pinId) {
    return `${componentId}:${pinId}`;
}

function isGndPin(pinId) {
    return pinId === 'GND' || pinId.startsWith('GND_');
}

function isHighSource(compType, pinId, pinStates) {
    if (compType !== 'pico') return false;
    if (pinId === '3V3' || pinId === 'VBUS' || pinId === 'VSYS') return true;
    if (pinId.startsWith('GP')) {
        return Boolean(pinStates[pinId]);
    }
    return false;
}

/**
 * Membangun graf konektivitas dari kabel, resistor (selalu konduktor),
 * dan push button (konduktor HANYA saat ditekan).
 */
function buildGraph(circuit) {
    const compMap = new Map();
    const adj = new Map();

    const addEdge = (a, b, ohms = 0, viaComponentId = null) => {
        if (!adj.has(a)) adj.set(a, []);
        if (!adj.has(b)) adj.set(b, []);
        adj.get(a).push({ to: b, ohms, viaComponentId });
        adj.get(b).push({ to: a, ohms, viaComponentId });
    };

    for (const comp of circuit.components || []) {
        compMap.set(comp.id, comp);

        if (comp.type === 'resistor') {
            const ohms = Number(comp.props?.ohms || 220);
            addEdge(nodeKey(comp.id, '1'), nodeKey(comp.id, '2'), ohms, comp.id);
        } else if (comp.type === 'button' && comp.props?.pressed) {
            addEdge(nodeKey(comp.id, '1'), nodeKey(comp.id, '2'), 0, comp.id);
        }
    }

    for (const wire of circuit.wires || []) {
        if (!wire.from || !wire.to) continue;
        addEdge(
            nodeKey(wire.from.componentId, wire.from.pin),
            nodeKey(wire.to.componentId, wire.to.pin),
            0,
            null
        );
    }

    return { compMap, adj };
}

/**
 * BFS dari suatu node untuk mencari jalur menuju pin target yang memenuhi predicate.
 * Mengembalikan { found, ohms, node } jika ketemu.
 */
function findPath(graph, startKey, predicate) {
    const visited = new Map(); // key -> min ohms
    const queue = [{ key: startKey, ohms: 0 }];
    visited.set(startKey, 0);

    while (queue.length > 0) {
        const current = queue.shift();
        const sep = current.key.indexOf(':');
        const compId = current.key.slice(0, sep);
        const pinId = current.key.slice(sep + 1);
        const comp = graph.compMap.get(compId);

        if (current.key !== startKey && comp && predicate(comp, pinId)) {
            return { found: true, ohms: current.ohms, node: current.key, pinId, comp };
        }

        const neighbors = graph.adj.get(current.key) || [];
        for (const edge of neighbors) {
            const nextOhms = current.ohms + edge.ohms;
            if (!visited.has(edge.to) || nextOhms < visited.get(edge.to)) {
                visited.set(edge.to, nextOhms);
                queue.push({ key: edge.to, ohms: nextOhms });
            }
        }
    }

    return { found: false, ohms: 0, node: null, pinId: null, comp: null };
}

/**
 * Hitung kecerahan LED (0..1) berdasarkan total hambatan seri.
 * 220–330 Ω -> terang penuh (0.95–1.0), 1000 Ω -> redup (~0.45).
 */
function computeBrightness(totalOhms) {
    if (totalOhms <= 0) return 1.0;
    if (totalOhms <= 220) return 1.0;
    if (totalOhms <= 330) return 0.92;
    if (totalOhms <= 470) return 0.78;
    if (totalOhms <= 1000) return 0.45;
    return Math.max(0.2, 330 / totalOhms);
}

/**
 * Mengevaluasi seluruh rangkaian berdasarkan state pin GPIO saat ini.
 *
 * @param {object} circuit - format circuit_json { components, wires }
 * @param {object} pinStates - peta { GP15: 1, LED: 1, ... }
 * @returns {{ leds: object, buzzers: object, onboardLed: boolean, warnings: string[] }}
 */
export function evaluateCircuit(circuit, pinStates = {}) {
    const graph = buildGraph(circuit);
    const leds = {};
    const buzzers = {};
    const warnings = [];
    const seenWarnings = new Set();

    const pushWarning = (msg) => {
        if (!seenWarnings.has(msg)) {
            seenWarnings.add(msg);
            warnings.push(msg);
        }
    };

    for (const comp of circuit.components || []) {
        if (comp.type === 'led') {
            const anodeKey = nodeKey(comp.id, 'A');
            const cathodeKey = nodeKey(comp.id, 'C');

            const anodeHigh = findPath(graph, anodeKey, (c, p) => isHighSource(c.type, p, pinStates));
            const cathodeGnd = findPath(graph, cathodeKey, (c, p) => c.type === 'pico' && isGndPin(p));

            // Deteksi polaritas terbalik (katoda dapat HIGH & anoda ke GND)
            const cathodeHigh = findPath(graph, cathodeKey, (c, p) => isHighSource(c.type, p, pinStates));
            const anodeGnd = findPath(graph, anodeKey, (c, p) => c.type === 'pico' && isGndPin(p));

            const ledWarnings = [];
            let lit = false;
            let brightness = 0;
            const totalOhms = anodeHigh.ohms + cathodeGnd.ohms;

            if (anodeHigh.found && cathodeGnd.found) {
                lit = true;
                brightness = computeBrightness(totalOhms);

                if (totalOhms === 0) {
                    const msg = `LED (${comp.id}): Tanpa resistor pembatas arus — pada alat asli disarankan resistor 220–330 Ω.`;
                    ledWarnings.push(msg);
                    pushWarning(msg);
                }
            } else if (cathodeHigh.found && anodeGnd.found) {
                const msg = `LED (${comp.id}): Polaritas LED terbalik! Tukar kaki anoda (+) dan katoda (-).`;
                ledWarnings.push(msg);
                pushWarning(msg);
            } else if (anodeHigh.found && !cathodeGnd.found) {
                const msg = `LED (${comp.id}): Katoda (-) belum tersambung ke GND.`;
                ledWarnings.push(msg);
                pushWarning(msg);
            }

            leds[comp.id] = {
                lit,
                brightness,
                totalOhms,
                warnings: ledWarnings,
            };
        } else if (comp.type === 'buzzer') {
            const posKey = nodeKey(comp.id, '+');
            const negKey = nodeKey(comp.id, '-');

            const posHigh = findPath(graph, posKey, (c, p) => isHighSource(c.type, p, pinStates));
            const negGnd = findPath(graph, negKey, (c, p) => c.type === 'pico' && isGndPin(p));

            const active = posHigh.found && negGnd.found;
            if (posHigh.found && !negGnd.found) {
                pushWarning(`Buzzer (${comp.id}): Pin negatif (-) belum tersambung ke GND.`);
            }

            buzzers[comp.id] = { active };
        }
    }

    return {
        leds,
        buzzers,
        onboardLed: Boolean(pinStates.LED),
        warnings,
    };
}

/**
 * Bernilai true bila Push Button yang sedang ditekan menghubungkan GP{gpioNum} ke GND.
 */
export function isPinPulledLow(circuit, gpioNum) {
    const graph = buildGraph(circuit);
    const pico = (circuit.components || []).find((c) => c.type === 'pico');
    if (!pico) return false;

    const pinName = `GP${gpioNum}`;
    const result = findPath(graph, nodeKey(pico.id, pinName), (c, p) => c.type === 'pico' && isGndPin(p));
    return result.found;
}

/**
 * Bernilai true bila Push Button yang sedang ditekan menghubungkan GP{gpioNum} ke 3V3/VBUS.
 */
export function isPinPulledHigh(circuit, gpioNum) {
    const graph = buildGraph(circuit);
    const pico = (circuit.components || []).find((c) => c.type === 'pico');
    if (!pico) return false;

    const pinName = `GP${gpioNum}`;
    const result = findPath(
        graph,
        nodeKey(pico.id, pinName),
        (c, p) => c.type === 'pico' && (p === '3V3' || p === 'VBUS' || p === 'VSYS')
    );
    return result.found;
}
