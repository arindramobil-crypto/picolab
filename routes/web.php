<?php

use App\Http\Controllers\SimController;
use Illuminate\Support\Facades\Route;

Route::get('/', [SimController::class, 'home'])->name('home');
Route::get('/sim', [SimController::class, 'index'])->name('sim.index');
Route::get('/sim/{share_code}', [SimController::class, 'show'])->name('sim.show');
Route::post('/api/projects', [SimController::class, 'store'])->name('api.projects.store');
