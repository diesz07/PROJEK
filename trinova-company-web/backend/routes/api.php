<?php
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['ok' => true, 'service' => 'Trinova API']));
Route::get('/setup/status', fn () => response()->json(['configured' => User::query()->exists()]))->middleware('throttle:30,1');
Route::post('/setup', function (Request $request) {
    if (User::query()->exists()) return response()->json(['message' => 'Setup sudah selesai.'], 409);
    $data = $request->validate(['name' => 'required|string|max:120', 'email' => 'required|email|max:255|unique:users,email', 'password' => 'required|string|min:12|confirmed', 'setup_key' => 'required|string|max:128']);
    $expected = (string) config('trinova.setup_key');
    if ($expected === '' || !hash_equals($expected, $data['setup_key'])) return response()->json(['message' => 'Kode pemasangan tidak valid.'], 403);
    $user = User::create(['name' => $data['name'], 'email' => strtolower($data['email']), 'password' => Hash::make($data['password'])]);
    return response()->json(['token' => $user->createToken('trinova-dashboard')->plainTextToken, 'user' => $user]);
})->middleware('throttle:5,1');
Route::post('/login', function (Request $request) {
    $data = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
    $user = User::query()->where('email', strtolower($data['email']))->first();
    if (!$user || !Hash::check($data['password'], $user->password)) return response()->json(['message' => 'Email atau kata sandi salah.'], 422);
    return response()->json(['token' => $user->createToken('trinova-dashboard')->plainTextToken, 'user' => $user]);
})->middleware('throttle:5,1');
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', fn (Request $request) => $request->user());
    Route::post('/logout', function (Request $request) { $request->user()->currentAccessToken()->delete(); return response()->json(['ok' => true]); });
    Route::get('/workspace', function (Request $request) {
        $row = DB::table('workspace_states')->where('user_id', $request->user()->id)->first();
        return response()->json(['data' => $row ? json_decode($row->data, true) : null]);
    });
    Route::put('/workspace', function (Request $request) {
        $data = $request->validate(['data' => 'required|array']);
        $now = now(); $json = json_encode($data['data'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
        $query = DB::table('workspace_states')->where('user_id', $request->user()->id);
        if ($query->exists()) $query->update(['data' => $json, 'updated_at' => $now]);
        else DB::table('workspace_states')->insert(['user_id' => $request->user()->id, 'data' => $json, 'created_at' => $now, 'updated_at' => $now]);
        return response()->json(['ok' => true]);
    });

    Route::get('/contact-messages', function () {
        $messages = DB::table('contact_messages')->orderByDesc('id')->limit(100)->get();
        $unread = DB::table('contact_messages')->whereNull('read_at')->count();
        return response()->json(['messages' => $messages, 'unread_count' => (int) $unread]);
    });
    Route::patch('/contact-messages/{id}/read', function ($id) {
        $msgId = (int) $id;
        $now = now()->toIso8601String();
        $affected = DB::table('contact_messages')->where('id', $msgId)->update(['read_at' => $now]);
        if (!$affected && !DB::table('contact_messages')->where('id', $msgId)->exists()) {
            return response()->json(['message' => 'Pesan tidak ditemukan.'], 404);
        }
        return response()->json(['ok' => true, 'id' => $msgId, 'read_at' => $now]);
    });
    Route::delete('/contact-messages/{id}', function ($id) {
        $msgId = (int) $id;
        DB::table('contact_messages')->where('id', $msgId)->delete();
        return response()->json(['ok' => true, 'id' => $msgId]);
    });
});

Route::post('/contact', function (\Illuminate\Http\Request $request) {
    $data = $request->validate([
        'name' => ['required', 'string', 'max:120'],
        'email' => ['required', 'email', 'max:160'],
        'company' => ['nullable', 'string', 'max:160'],
        'message' => ['required', 'string', 'max:3000'],
    ]);
    $now = now()->toIso8601String();
    $id = \Illuminate\Support\Facades\DB::table('contact_messages')->insertGetId([
        'name' => trim($data['name']),
        'email' => trim($data['email']),
        'company' => isset($data['company']) ? trim((string) $data['company']) : null,
        'message' => trim($data['message']),
        'mail_sent' => 0,
        'created_at' => $now,
    ]);
    $safeName = str_replace(["\r", "\n"], ' ', trim($data['name']));
    $safeEmail = str_replace(["\r", "\n"], '', trim($data['email']));
    $safeCompany = str_replace(["\r", "\n"], ' ', trim((string) ($data['company'] ?? '-')));
    if ($safeCompany === '') $safeCompany = '-';
    $to = 'trinovadigitama@gmail.com';
    $subject = '=?UTF-8?B?' . base64_encode('[Trinova Digitama] Pesan Diskusi Baru dari ' . $safeName) . '?=';
    $body = "Pesan diskusi baru dari website Trinova Digitama:\n\n"
        . "Nama: {$safeName}\n"
        . "Email: {$safeEmail}\n"
        . "Nama Usaha: {$safeCompany}\n"
        . "Waktu: {$now}\n\n"
        . "Pesan:\n" . trim($data['message']) . "\n";
    $headers = "From: Trinova Digitama <noreply@trinovadigitama.my.id>\r\n"
        . "Reply-To: {$safeEmail}\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n";
    $sent = @mail($to, $subject, $body, $headers);
    if ($sent) {
        \Illuminate\Support\Facades\DB::table('contact_messages')->where('id', $id)->update(['mail_sent' => 1]);
    }
    return response()->json([
        'ok' => true,
        'saved' => true,
        'emailed' => (bool) $sent,
        'message' => 'Terima kasih. Pesan Anda telah diterima dan dikirim ke trinovadigitama@gmail.com.',
    ], 200);
})->middleware('throttle:10,1');