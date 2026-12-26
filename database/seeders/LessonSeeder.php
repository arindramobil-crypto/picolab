<?php

namespace Database\Seeders;

use App\Models\Lesson;
use Illuminate\Database\Seeder;

class LessonSeeder extends Seeder
{
    /**
     * Menambahkan 4 latihan bertahap PicoSim Lab (Level 1 - Level 4).
     */
    public function run(): void
    {
        $lessons = [
            [
                'slug' => 'lampu-pertama',
                'level' => 1,
                'title' => 'Lampu Pertama',
                'description' => 'Pasang 1 LED merah ke GP15 melalui resistor 220 Ω menuju GND, lalu nyalakan menggunakan led.on().',
                'goal_text' => 'Sambungkan LED merah ke GP15 lewat resistor 220 Ω dan GND, lalu jalankan kode yang memanggil led.on().',
                'starter_circuit_json' => [
                    'components' => [
                        ['id' => 'pico-1', 'type' => 'pico', 'x' => 100, 'y' => 45, 'props' => []],
                        ['id' => 'res-1', 'type' => 'resistor', 'x' => 330, 'y' => 320, 'props' => ['ohms' => 220]],
                        ['id' => 'led-1', 'type' => 'led', 'x' => 465, 'y' => 280, 'props' => ['color' => 'red']],
                    ],
                    'wires' => [
                        ['id' => 'w-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP15'], 'to' => ['componentId' => 'res-1', 'pin' => '1'], 'color' => '#ef4444'],
                        ['id' => 'w-2', 'from' => ['componentId' => 'res-1', 'pin' => '2'], 'to' => ['componentId' => 'led-1', 'pin' => 'A'], 'color' => '#eab308'],
                        ['id' => 'w-3', 'from' => ['componentId' => 'led-1', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],
                    ],
                ],
                'starter_code' => <<<'PY'
from machine import Pin

# Hubungkan LED merah ke pin GP15
led = Pin(15, Pin.OUT)
led.on()
print("LED merah GP15 menyala!")
PY,
                'expected_rules_json' => [
                    'min_leds' => 1,
                    'required_pins' => ['GP15'],
                    'require_resistor' => true,
                    'require_gnd' => true,
                    'require_code_tokens' => ['led.on'],
                    'hint' => 'Pastikan 1 LED terhubung ke GP15 lewat resistor 220 Ω ke GND, dan kode memanggil led.on().',
                ],
            ],
            [
                'slug' => 'lampu-kedip-blink',
                'level' => 2,
                'title' => 'Lampu Kedip (Blink)',
                'description' => 'Pelajari perulangan while True dan jeda waktu untuk membuat LED merah di GP15 berkedip otomatis.',
                'goal_text' => 'Gunakan while True, led.toggle(), dan time.sleep(0.5) agar LED di GP15 berkedip tiap setengah detik.',
                'starter_circuit_json' => [
                    'components' => [
                        ['id' => 'pico-1', 'type' => 'pico', 'x' => 100, 'y' => 45, 'props' => []],
                        ['id' => 'res-1', 'type' => 'resistor', 'x' => 330, 'y' => 320, 'props' => ['ohms' => 220]],
                        ['id' => 'led-1', 'type' => 'led', 'x' => 465, 'y' => 280, 'props' => ['color' => 'red']],
                    ],
                    'wires' => [
                        ['id' => 'w-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP15'], 'to' => ['componentId' => 'res-1', 'pin' => '1'], 'color' => '#ef4444'],
                        ['id' => 'w-2', 'from' => ['componentId' => 'res-1', 'pin' => '2'], 'to' => ['componentId' => 'led-1', 'pin' => 'A'], 'color' => '#eab308'],
                        ['id' => 'w-3', 'from' => ['componentId' => 'led-1', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],
                    ],
                ],
                'starter_code' => <<<'PY'
from machine import Pin
import time

led = Pin(15, Pin.OUT)

while True:
    led.toggle()
    time.sleep(0.5)
PY,
                'expected_rules_json' => [
                    'min_leds' => 1,
                    'required_pins' => ['GP15'],
                    'require_resistor' => true,
                    'require_gnd' => true,
                    'require_code_tokens' => ['while True', 'toggle(', 'sleep('],
                    'hint' => 'Gunakan while True, led.toggle(), dan time.sleep(0.5) pada rangkaian LED GP15 + resistor + GND.',
                ],
            ],
            [
                'slug' => 'lampu-lalu-lintas',
                'level' => 3,
                'title' => 'Lampu Lalu Lintas (3 LED)',
                'description' => 'Rangkai 3 LED (merah GP13, kuning GP14, hijau GP15) agar menyala bergantian seperti lampu lalu lintas.',
                'goal_text' => 'Pasang LED merah di GP13, kuning di GP14, dan hijau di GP15 dengan masing-masing resistor 220 Ω ke GND.',
                'starter_circuit_json' => [
                    'components' => [
                        ['id' => 'pico-1', 'type' => 'pico', 'x' => 80, 'y' => 45, 'props' => []],
                        ['id' => 'res-r', 'type' => 'resistor', 'x' => 295, 'y' => 195, 'props' => ['ohms' => 220]],
                        ['id' => 'led-r', 'type' => 'led', 'x' => 430, 'y' => 155, 'props' => ['color' => 'red']],
                        ['id' => 'res-y', 'type' => 'resistor', 'x' => 295, 'y' => 270, 'props' => ['ohms' => 220]],
                        ['id' => 'led-y', 'type' => 'led', 'x' => 430, 'y' => 235, 'props' => ['color' => 'yellow']],
                        ['id' => 'res-g', 'type' => 'resistor', 'x' => 295, 'y' => 345, 'props' => ['ohms' => 220]],
                        ['id' => 'led-g', 'type' => 'led', 'x' => 430, 'y' => 315, 'props' => ['color' => 'green']],
                    ],
                    'wires' => [
                        ['id' => 'wr-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP13'], 'to' => ['componentId' => 'res-r', 'pin' => '1'], 'color' => '#ef4444'],
                        ['id' => 'wr-2', 'from' => ['componentId' => 'res-r', 'pin' => '2'], 'to' => ['componentId' => 'led-r', 'pin' => 'A'], 'color' => '#ef4444'],
                        ['id' => 'wr-3', 'from' => ['componentId' => 'led-r', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],

                        ['id' => 'wy-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP14'], 'to' => ['componentId' => 'res-y', 'pin' => '1'], 'color' => '#eab308'],
                        ['id' => 'wy-2', 'from' => ['componentId' => 'res-y', 'pin' => '2'], 'to' => ['componentId' => 'led-y', 'pin' => 'A'], 'color' => '#eab308'],
                        ['id' => 'wy-3', 'from' => ['componentId' => 'led-y', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],

                        ['id' => 'wg-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP15'], 'to' => ['componentId' => 'res-g', 'pin' => '1'], 'color' => '#22c55e'],
                        ['id' => 'wg-2', 'from' => ['componentId' => 'res-g', 'pin' => '2'], 'to' => ['componentId' => 'led-g', 'pin' => 'A'], 'color' => '#22c55e'],
                        ['id' => 'wg-3', 'from' => ['componentId' => 'led-g', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],
                    ],
                ],
                'starter_code' => <<<'PY'
from machine import Pin
import time

merah = Pin(13, Pin.OUT)
kuning = Pin(14, Pin.OUT)
hijau = Pin(15, Pin.OUT)

while True:
    # Lampu Merah
    merah.on()
    kuning.off()
    hijau.off()
    print("MERAH - Berhenti")
    time.sleep(1.5)

    # Lampu Kuning
    merah.off()
    kuning.on()
    print("KUNING - Siap-siap")
    time.sleep(0.8)

    # Lampu Hijau
    kuning.off()
    hijau.on()
    print("HIJAU - Jalan")
    time.sleep(1.5)
PY,
                'expected_rules_json' => [
                    'min_leds' => 3,
                    'required_pins' => ['GP13', 'GP14', 'GP15'],
                    'require_resistor' => true,
                    'require_gnd' => true,
                    'require_code_tokens' => ['while True', 'sleep('],
                    'hint' => 'Pastikan 3 LED terhubung ke GP13, GP14, dan GP15 melalui resistor ke GND.',
                ],
            ],
            [
                'slug' => 'saklar-tombol-ke-led',
                'level' => 4,
                'title' => 'Saklar Tombol ke LED',
                'description' => 'Gunakan Push Button sebagai input digital (PULL_UP) di GP14 untuk menyalakan LED merah di GP15 saat tombol ditekan.',
                'goal_text' => 'Pasang Push Button ke GP14 dan GND (mode Pin.IN, Pin.PULL_UP), serta LED di GP15 yang menyala saat tombol ditekan.',
                'starter_circuit_json' => [
                    'components' => [
                        ['id' => 'pico-1', 'type' => 'pico', 'x' => 85, 'y' => 45, 'props' => []],
                        ['id' => 'btn-1', 'type' => 'button', 'x' => 315, 'y' => 170, 'props' => ['pressed' => false]],
                        ['id' => 'res-1', 'type' => 'resistor', 'x' => 315, 'y' => 315, 'props' => ['ohms' => 220]],
                        ['id' => 'led-1', 'type' => 'led', 'x' => 460, 'y' => 280, 'props' => ['color' => 'red']],
                    ],
                    'wires' => [
                        ['id' => 'wb-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP14'], 'to' => ['componentId' => 'btn-1', 'pin' => '1'], 'color' => '#3b82f6'],
                        ['id' => 'wb-2', 'from' => ['componentId' => 'btn-1', 'pin' => '2'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],

                        ['id' => 'wl-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP15'], 'to' => ['componentId' => 'res-1', 'pin' => '1'], 'color' => '#ef4444'],
                        ['id' => 'wl-2', 'from' => ['componentId' => 'res-1', 'pin' => '2'], 'to' => ['componentId' => 'led-1', 'pin' => 'A'], 'color' => '#eab308'],
                        ['id' => 'wl-3', 'from' => ['componentId' => 'led-1', 'pin' => 'C'], 'to' => ['componentId' => 'pico-1', 'pin' => 'GND_18'], 'color' => '#1e293b'],
                    ],
                ],
                'starter_code' => <<<'PY'
from machine import Pin
import time

tombol = Pin(14, Pin.IN, Pin.PULL_UP)
led = Pin(15, Pin.OUT)

print("Tekan dan tahan Push Button di kanvas!")

while True:
    if tombol.value() == 0:
        led.on()
    else:
        led.off()
    time.sleep_ms(50)
PY,
                'expected_rules_json' => [
                    'min_leds' => 1,
                    'min_buttons' => 1,
                    'required_pins' => ['GP14', 'GP15'],
                    'require_resistor' => true,
                    'require_gnd' => true,
                    'require_code_tokens' => ['PULL_UP', 'value()'],
                    'hint' => 'Pastikan ada Push Button di GP14 → GND (Pin.IN, Pin.PULL_UP) dan LED di GP15 → resistor → GND.',
                ],
            ],
        ];

        foreach ($lessons as $data) {
            Lesson::updateOrCreate(
                ['slug' => $data['slug']],
                $data
            );
        }
    }
}
