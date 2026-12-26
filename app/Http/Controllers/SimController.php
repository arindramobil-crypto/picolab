<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Project;
use Illuminate\Contracts\View\View;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SimController extends Controller
{
    /**
     * Halaman beranda daftar 4 latihan bertahap dan tombol Buka Simulator Kosong.
     */
    public function home(): View
    {
        $lessons = Lesson::query()->orderBy('level')->orderBy('id')->get();

        return view('home', [
            'lessons' => $lessons,
        ]);
    }

    /**
     * Halaman simulator (/sim) — kanvas kosong atau memuat latihan (?lesson=slug).
     */
    public function index(Request $request): View
    {
        $lessonSlug = $request->query('lesson');
        $lesson = $lessonSlug
            ? Lesson::where('slug', $lessonSlug)->first()
            : null;

        $initialCircuit = $lesson?->starter_circuit_json ?? [
            'components' => [
                [
                    'id' => 'pico-1',
                    'type' => 'pico',
                    'x' => 110,
                    'y' => 50,
                    'props' => [],
                ],
            ],
            'wires' => [],
        ];

        $initialCode = $lesson?->starter_code ?? implode("\n", [
            'from machine import Pin',
            'import time',
            '',
            '# Contoh awal: siapkan pin output di GP15',
            'led = Pin(15, Pin.OUT)',
            'led.on()',
            'print("Halo dari PicoSim Lab!")',
        ]);

        return view('sim', [
            'projectTitle' => $lesson?->title ?? 'Proyek Baru',
            'shareCode' => null,
            'lesson' => $lesson,
            'initialCircuit' => $initialCircuit,
            'initialCode' => $initialCode,
        ]);
    }

    /**
     * Membuka kembali proyek tersimpan berdasarkan share_code 8 karakter.
     */
    public function show(string $share_code): View
    {
        $project = Project::with('lesson')->where('share_code', $share_code)->firstOrFail();

        return view('sim', [
            'projectTitle' => $project->title,
            'shareCode' => $project->share_code,
            'lesson' => $project->lesson,
            'initialCircuit' => $project->circuit_json,
            'initialCode' => $project->python_code,
        ]);
    }

    /**
     * Menyimpan proyek baru atau memperbarui proyek yang sudah ada via share_code.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'share_code' => ['nullable', 'string', 'size:8'],
            'title' => ['required', 'string', 'max:120'],
            'lesson_id' => ['nullable', 'integer', 'exists:lessons,id'],
            'circuit_json' => ['required', 'array'],
            'python_code' => ['required', 'string'],
        ]);

        $existing = ! empty($validated['share_code'])
            ? Project::where('share_code', $validated['share_code'])->first()
            : null;

        if ($existing) {
            $existing->update([
                'title' => $validated['title'],
                'lesson_id' => $validated['lesson_id'] ?? $existing->lesson_id,
                'circuit_json' => $validated['circuit_json'],
                'python_code' => $validated['python_code'],
            ]);
            $project = $existing;
            $status = 200;
        } else {
            do {
                $shareCode = Str::lower(Str::random(8));
            } while (Project::where('share_code', $shareCode)->exists());

            $project = Project::create([
                'share_code' => $shareCode,
                'title' => $validated['title'],
                'lesson_id' => $validated['lesson_id'] ?? null,
                'circuit_json' => $validated['circuit_json'],
                'python_code' => $validated['python_code'],
            ]);
            $status = 201;
        }

        return response()->json([
            'ok' => true,
            'share_code' => $project->share_code,
            'share_url' => route('sim.show', $project->share_code),
        ], $status);
    }
}
