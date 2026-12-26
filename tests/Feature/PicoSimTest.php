<?php

namespace Tests\Feature;

use Database\Seeders\LessonSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PicoSimTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_page_displays_four_progressive_lessons(): void
    {
        $this->seed(LessonSeeder::class);

        $response = $this->get('/');

        $response->assertOk()
            ->assertSee('Buka Simulator Kosong')
            ->assertSee('Lampu Pertama')
            ->assertSee('Lampu Kedip (Blink)')
            ->assertSee('Lampu Lalu Lintas (3 LED)')
            ->assertSee('Saklar Tombol ke LED');
    }

    public function test_store_project_via_api_returns_share_code_and_can_be_reopened(): void
    {
        $this->seed(LessonSeeder::class);

        $circuit = [
            'components' => [
                ['id' => 'pico-1', 'type' => 'pico', 'x' => 100, 'y' => 45, 'props' => []],
                ['id' => 'led-1', 'type' => 'led', 'x' => 420, 'y' => 260, 'props' => ['color' => 'green']],
            ],
            'wires' => [
                ['id' => 'w-1', 'from' => ['componentId' => 'pico-1', 'pin' => 'GP15'], 'to' => ['componentId' => 'led-1', 'pin' => 'A'], 'color' => '#22c55e'],
            ],
        ];

        $code = "from machine import Pin\nled = Pin(15, Pin.OUT)\nled.on()";

        $response = $this->postJson('/api/projects', [
            'title' => 'Eksperimen LED Hijau',
            'circuit_json' => $circuit,
            'python_code' => $code,
        ]);

        $response->assertCreated()
            ->assertJson(['ok' => true])
            ->assertJsonStructure(['ok', 'share_code', 'share_url']);

        $shareCode = $response->json('share_code');
        $this->assertSame(8, strlen($shareCode));

        $showResponse = $this->get('/sim/'.$shareCode);
        $showResponse->assertOk()
            ->assertSee('Eksperimen LED Hijau');
    }
}
