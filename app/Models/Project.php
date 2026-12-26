<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Project extends Model
{
    /**
     * Kolom yang boleh diisi secara mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'share_code',
        'title',
        'lesson_id',
        'circuit_json',
        'python_code',
    ];

    /**
     * Cast circuit_json menjadi array PHP secara otomatis.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'circuit_json' => 'array',
        ];
    }

    /**
     * Relasi opsional ke latihan asal proyek ini.
     */
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
