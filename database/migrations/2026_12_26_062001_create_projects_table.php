<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Membuat tabel projects untuk menyimpan proyek rangkaian pengguna.
     */
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->string('share_code', 8)->unique();
            $table->string('title');
            $table->foreignId('lesson_id')->nullable()->constrained()->nullOnDelete();
            $table->json('circuit_json');
            $table->text('python_code');
            $table->timestamps();
        });
    }

    /**
     * Menghapus tabel projects saat rollback.
     */
    public function down(): void
    {
        Schema::dropIfExists('projects');
    }
};
