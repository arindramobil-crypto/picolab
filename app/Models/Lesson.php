<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lesson extends Model
{
    /**
     * Kolom yang boleh diisi secara mass assignment.
     *
     * @var list<string>
     */
    protected $fillable = [
        'slug',
        'level',
        'title',
        'description',
        'goal_text',
        'starter_circuit_json',
        'starter_code',
        'expected_rules_json',
    ];

    /**
     * Cast kolom JSON dan integer agar otomatis menjadi array/int di PHP.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'level' => 'integer',
            'starter_circuit_json' => 'array',
            'expected_rules_json' => 'array',
        ];
    }

    /**
     * Daftar proyek yang dibuat dari latihan ini.
     */
    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }
}
