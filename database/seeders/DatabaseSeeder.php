<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Menjalankan seluruh seeder aplikasi PicoSim Lab.
     */
    public function run(): void
    {
        $this->call([
            LessonSeeder::class,
        ]);
    }
}
