/**
 * Engine eksekusi Python berbasis Skulpt dengan mock modul `machine` dan `time`/`utime`.
 * Seluruh `sleep()` dan `sleep_ms()` berjalan asynchronous agar `while True` tidak membekukan browser.
 */

function translatePythonError(err) {
    const raw = err ? err.toString() : 'Error tidak diketahui';

    if (raw.includes('SyntaxError')) {
        return `SyntaxError: Ada kesalahan penulisan sintaks Python. Cek tanda titik dua (:), kurung, atau kutip.\nDetail: ${raw}`;
    }
    if (raw.includes('IndentationError')) {
        return `IndentationError: Indentasi (spasi) baris kode tidak rapi. Gunakan 4 spasi di dalam blok if/while/for.\nDetail: ${raw}`;
    }
    if (raw.includes('NameError')) {
        return `NameError: Ada nama variabel atau fungsi yang belum dikenal/didefinisikan.\nDetail: ${raw}`;
    }
    if (raw.includes('TypeError')) {
        return `TypeError: Tipe argumen fungsi tidak sesuai.\nDetail: ${raw}`;
    }
    if (raw.includes('ValueError')) {
        return `ValueError: Nilai yang diberikan tidak valid.\nDetail: ${raw}`;
    }

    return raw;
}

export class PythonRunner {
    constructor({ onPrint, onError, onPinChange, onReadPin, onStop }) {
        this.onPrint = onPrint || (() => {});
        this.onError = onError || (() => {});
        this.onPinChange = onPinChange || (() => {});
        this.onReadPin = onReadPin || (() => 0);
        this.onStop = onStop || (() => {});

        this.running = false;
        this.runToken = 0;
        this.pinStates = {};
        this.startMs = performance.now();
    }

    isRunning() {
        return this.running;
    }

    stop() {
        this.runToken += 1;
        this.running = false;
        this.pinStates = {};
        this.onStop();
    }

    normalizePinName(id) {
        if (id === 'LED' || id === 'led') return 'LED';
        const num = Number(id);
        if (Number.isFinite(num)) {
            return `GP${num}`;
        }
        return String(id).toUpperCase();
    }

    buildMachineModule() {
        const runner = this;
        const Sk = window.Sk;

        return function ($builtinmodule) {
            const mod = {};

            const PinClass = Sk.misceval.buildClass(mod, function ($gbl, $loc) {
                $loc.OUT = new Sk.builtin.int_(1);
                $loc.IN = new Sk.builtin.int_(0);
                $loc.PULL_UP = new Sk.builtin.int_(1);
                $loc.PULL_DOWN = new Sk.builtin.int_(2);

                $loc.__init__ = new Sk.builtin.func(function (self, id, mode, pull) {
                    const jsId = Sk.ffi.remapToJs(id);
                    const pinName = runner.normalizePinName(jsId);
                    self._pinName = pinName;
                    self._gpioNum = Number.isFinite(Number(jsId)) ? Number(jsId) : null;
                    self._mode = mode !== undefined ? Sk.ffi.remapToJs(mode) : -1;
                    self._pull = pull !== undefined ? Sk.ffi.remapToJs(pull) : -1;

                    if (runner.pinStates[pinName] === undefined) {
                        runner.pinStates[pinName] = 0;
                    }
                    return Sk.builtin.none.none$;
                });

                $loc.value = new Sk.builtin.func(function (self, val) {
                    if (val === undefined) {
                        if (self._mode === 0 && self._gpioNum !== null) {
                            const reading = runner.onReadPin(self._gpioNum, self._pull);
                            return new Sk.builtin.int_(reading ? 1 : 0);
                        }
                        return new Sk.builtin.int_(runner.pinStates[self._pinName] ? 1 : 0);
                    }

                    const nextVal = Sk.ffi.remapToJs(val) ? 1 : 0;
                    runner.pinStates[self._pinName] = nextVal;
                    runner.onPinChange(self._pinName, nextVal, { ...runner.pinStates });
                    return Sk.builtin.none.none$;
                });

                $loc.on = new Sk.builtin.func(function (self) {
                    runner.pinStates[self._pinName] = 1;
                    runner.onPinChange(self._pinName, 1, { ...runner.pinStates });
                    return Sk.builtin.none.none$;
                });

                $loc.off = new Sk.builtin.func(function (self) {
                    runner.pinStates[self._pinName] = 0;
                    runner.onPinChange(self._pinName, 0, { ...runner.pinStates });
                    return Sk.builtin.none.none$;
                });

                $loc.toggle = new Sk.builtin.func(function (self) {
                    const nextVal = runner.pinStates[self._pinName] ? 0 : 1;
                    runner.pinStates[self._pinName] = nextVal;
                    runner.onPinChange(self._pinName, nextVal, { ...runner.pinStates });
                    return Sk.builtin.none.none$;
                });
            }, 'Pin', []);

            mod.Pin = PinClass;
            return mod;
        };
    }

    buildTimeModule(activeToken) {
        const runner = this;
        const Sk = window.Sk;

        const asyncSleep = (ms) => {
            return Sk.misceval.promiseToSuspension(
                new Promise((resolve, reject) => {
                    if (runner.runToken !== activeToken || !runner.running) {
                        reject(new Error('__PICOSIM_STOPPED__'));
                        return;
                    }

                    let watchdog;
                    const cleanup = () => {
                        clearTimeout(timer);
                        clearInterval(watchdog);
                    };

                    const timer = setTimeout(() => {
                        cleanup();
                        if (runner.runToken !== activeToken || !runner.running) {
                            reject(new Error('__PICOSIM_STOPPED__'));
                        } else {
                            resolve(Sk.builtin.none.none$);
                        }
                    }, Math.max(0, ms));

                    // Cek pembatalan setiap 40 ms agar tombol Stop langsung terasa instan
                    watchdog = setInterval(() => {
                        if (runner.runToken !== activeToken || !runner.running) {
                            cleanup();
                            reject(new Error('__PICOSIM_STOPPED__'));
                        }
                    }, 40);
                })
            );
        };

        return function ($builtinmodule) {
            const mod = {};

            mod.sleep = new Sk.builtin.func(function (sec) {
                const seconds = Number(Sk.ffi.remapToJs(sec) || 0);
                return asyncSleep(seconds * 1000);
            });

            mod.sleep_ms = new Sk.builtin.func(function (ms) {
                const millis = Number(Sk.ffi.remapToJs(ms) || 0);
                return asyncSleep(millis);
            });

            mod.ticks_ms = new Sk.builtin.func(function () {
                return new Sk.builtin.int_(Math.round(performance.now() - runner.startMs));
            });

            mod.ticks_diff = new Sk.builtin.func(function (a, b) {
                return new Sk.builtin.int_(Sk.ffi.remapToJs(a) - Sk.ffi.remapToJs(b));
            });

            return mod;
        };
    }

    async run(code) {
        const Sk = window.Sk;
        if (!Sk) {
            this.onError('Engine Skulpt belum dimuat. Pastikan /vendor/skulpt/skulpt.min.js tersedia.');
            return;
        }

        // Hentikan sesi sebelumnya bila masih berjalan
        if (this.running) {
            this.stop();
        }

        const activeToken = this.runToken + 1;
        this.runToken = activeToken;
        this.running = true;
        this.pinStates = {};
        this.startMs = performance.now();

        let lineBuffer = '';
        const machineMod = this.buildMachineModule();
        const timeMod = this.buildTimeModule(activeToken);

        // Simpan referensi closure ke global agar tetap bekerja setelah di-minify Vite
        // dan tidak hilang saat Sk.importMainWithBody mereset Sk.sysmodules.
        window.__picosimModules = {
            machine: machineMod,
            time: timeMod,
            utime: timeMod,
        };

        Sk.configure({
            output: (text) => {
                if (this.runToken !== activeToken) return;
                lineBuffer += text;
                const parts = lineBuffer.split('\n');
                lineBuffer = parts.pop();
                parts.forEach((line) => this.onPrint(line));
            },
            read: (filename) => {
                if (filename === 'src/lib/machine.js' || filename === './machine.js') {
                    return 'var $builtinmodule = window.__picosimModules.machine;';
                }
                if (filename === 'src/lib/time.js' || filename === './time.js') {
                    return 'var $builtinmodule = window.__picosimModules.time;';
                }
                if (filename === 'src/lib/utime.js' || filename === './utime.js') {
                    return 'var $builtinmodule = window.__picosimModules.utime;';
                }
                if (Sk.builtinFiles && Sk.builtinFiles.files[filename] !== undefined) {
                    return Sk.builtinFiles.files[filename];
                }
                throw new Error(`File tidak ditemukan: ${filename}`);
            },
            execLimit: null,
            yieldLimit: 100,
        });

        try {
            await Sk.misceval.asyncToPromise(() =>
                Sk.importMainWithBody('<stdin>', false, code, true)
            );
            if (lineBuffer !== '' && this.runToken === activeToken) {
                this.onPrint(lineBuffer);
            }
            if (this.runToken === activeToken) {
                this.running = false;
            }
        } catch (err) {
            if (err && String(err.message || err).includes('__PICOSIM_STOPPED__')) {
                return;
            }
            if (this.runToken === activeToken) {
                this.running = false;
                this.onError(translatePythonError(err));
            }
        }
    }
}
