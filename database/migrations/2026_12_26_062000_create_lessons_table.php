<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Membuat tabel lessons untuk menyimpan daftar latihan PicoSim Lab.
     */
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->string('slug')->unique();
            $table->integer('level');
            $table->string('title');
            $table->text('description');
            $table->text('goal_text');
            $table->json('starter_circuit_json');
            $table->text('starter_code');
            $table->json('expected_rules_json');
            $table->timestamps();
        });
    }

    /**
     * Menghapus tabel lessons saat rollback.
     */
    public function down(): void
    {
        Schema::dropIfExists('lessons');
    }
};
