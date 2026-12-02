import { createClient } from "npm:@supabase/supabase-js@2.89.0";

const url = Deno.env.get("SUPABASE_URL")!;
const publicKey = Deno.env.get("SUPABASE_ANON_KEY") ||
  Object.values(JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}"))[0] as string;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
  Object.values(JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"))[0] as string;
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, secret, options);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json" },
});
const isUuid = (value: unknown) => typeof value === "string" &&
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const validNik = (value: unknown): value is string => typeof value === "string" && /^[0-9]{1,30}$/.test(value);
const validName = (value: unknown): value is string => typeof value === "string" && value.trim().length >= 2 && value.trim().length <= 100;
const internalEmail = (nik: string) => `${nik}@taskmate.invalid`;
function temporaryPassword() {
  return "Tm!" + Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return json({ error: "Metode tidak diizinkan." }, 405);
  try {
    const token = request.headers.get("Authorization")?.match(/^Bearer ([^ ]+)$/i)?.[1];
    if (!token) return json({ error: "Sesi diperlukan." }, 401);
    const { data: verified, error: jwtError } = await admin.auth.getUser(token);
    if (jwtError || !verified.user) return json({ error: "Sesi tidak berlaku." }, 401);
    const client = createClient(url, publicKey, { ...options, global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: gate, error: gateError } = await client.rpc("tm_account_gate");
    if (gateError || !gate?.active) return json({ error: "Akun tidak aktif atau sesi berakhir." }, 403);
    const raw = await request.text();
    if (raw.length > 64000) return json({ error: "Permintaan terlalu besar." }, 413);
    const body = JSON.parse(raw);

    if (body.action === "change-password") {
      const { current, password } = body;
      if (typeof current !== "string" || current.length > 128 || typeof password !== "string" ||
          password.length < 12 || new TextEncoder().encode(password).length > 72 || !/[a-z]/i.test(password) || !/[0-9]/.test(password) ||
          current === password || password === gate.nik) {
        return json({ error: "Password baru harus berbeda, 12–72 karakter, dan memuat huruf serta angka." }, 400);
      }
      const { data: sessionId, error: sessionError } = await client.rpc("tm_session_id");
      if (sessionError || !sessionId) return json({ error: "Sesi tidak berlaku." }, 401);
      const check = createClient(url, publicKey, options);
      const { data: checkData, error: checkError } = await check.auth.signInWithPassword({ email: internalEmail(gate.nik), password: current });
      if (checkError || checkData.user?.id !== verified.user.id) return json({ error: "Password saat ini salah." }, 400);
      await check.auth.signOut({ scope: "local" });
      const { error: changeError } = await admin.auth.admin.updateUserById(verified.user.id, { password });
      if (changeError) return json({ error: "Gagal mengubah password. Cek kebijakan password proyek." }, 400);
      const revoke = await admin.rpc("tm_revoke_sessions", { p_user: verified.user.id, p_keep: sessionId });
      if (revoke.error) return json({ error: "Password berubah. Hubungi Admin untuk pemulihan sesi." }, 500);
      const saved = await admin.rpc("tm_finish_password", { p_user: verified.user.id, p_session: sessionId });
      if (saved.error || !saved.data) return json({ error: "Password berubah. Hubungi Admin untuk pemulihan akun." }, 500);
      return json({ ok: true });
    }

    if (!isUuid(body.workspace)) return json({ error: "Tim tidak valid." }, 400);
    const { data: allowed, error: roleError } = await client.rpc("tm_workspace_admin", { p_workspace: body.workspace });
    if (roleError || allowed !== true) return json({ error: "Akses Admin diperlukan." }, 403);

    if (body.action === "create") {
      const rows = body.employees;
      if (!Array.isArray(rows) || rows.length < 1 || rows.length > 20) return json({ error: "Kirim 1–20 karyawan per permintaan." }, 400);
      const seen = new Set();
      for (const row of rows) {
        if (!row || !validNik(row.nik) || !validName(row.name) || seen.has(row.nik)) return json({ error: "Periksa NIK ganda atau data karyawan." }, 400);
        seen.add(row.nik);
      }
      const results = [];
      for (const row of rows) {
        const existing = await admin.from("profiles").select("id").eq("nik", row.nik).maybeSingle();
        if (existing.error) return json({ error: "Gagal memeriksa NIK." }, 503);
        if (existing.data) { results.push({ nik: row.nik, error: "NIK sudah digunakan." }); continue; }
        const password = temporaryPassword();
        const { error } = await admin.auth.admin.createUser({
          email: internalEmail(row.nik),
          password,
          email_confirm: true,
          app_metadata: { taskmate: { workspace: body.workspace, nik: row.nik, name: row.name.trim() } },
        });
        results.push(error ? { nik: row.nik, error: "Gagal membuat akun. Periksa NIK dan konfigurasi Auth." } :
          { nik: row.nik, name: row.name.trim(), password });
      }
      return json({ results });
    }

    if (!isUuid(body.user) || body.user === verified.user.id) return json({ error: "Pilih akun karyawan lain." }, 400);
    const { data: target, error: lookupError } = await admin.from("workspace_members")
      .select("user_id,role").eq("workspace_id", body.workspace).eq("user_id", body.user).maybeSingle();
    if (lookupError || target?.role !== "member") return json({ error: "Karyawan tidak ditemukan di tim ini." }, 404);

    if (body.action === "edit" && validName(body.name) && validNik(body.nik)) {
      const duplicate = await admin.from("profiles").select("id").eq("nik", body.nik).neq("id", body.user).maybeSingle();
      if (duplicate.error || duplicate.data) return json({ error: "NIK sudah digunakan atau belum dapat diperiksa." }, 409);
      const existing = await admin.from("profiles").select("nik").eq("id", body.user).single();
      if (existing.error) return json({ error: "Karyawan tidak ditemukan." }, 404);
      const { error } = await admin.auth.admin.updateUserById(body.user, {
        email: internalEmail(body.nik),
        email_confirm: true,
        app_metadata: { taskmate: { workspace: body.workspace, nik: body.nik, name: body.name.trim() } },
      });
      if (error) return json({ error: "Gagal menyimpan identitas. Periksa NIK." }, 409);
      if (existing.data.nik !== body.nik) {
        const { error: revokeError } = await admin.rpc("tm_revoke_sessions", { p_user: body.user });
        if (revokeError) return json({ error: "NIK sudah berubah. Minta karyawan masuk ulang." }, 500);
      }
      return json({ ok: true });
    }
    if (body.action === "activate" || body.action === "deactivate") {
      const active = body.action === "activate";
      const { error } = await admin.from("profiles").update({ active }).eq("id", body.user);
      if (error) return json({ error: "Gagal mengubah status akun." }, 500);
      if (!active) {
        const { error: revokeError } = await admin.rpc("tm_revoke_sessions", { p_user: body.user });
        if (revokeError) return json({ error: "Akun dinonaktifkan. Penghapusan sesi perlu diulang." }, 500);
      }
      return json({ ok: true });
    }
    if (body.action === "reset") {
      const blocked = await admin.from("profiles").update({ must_change_password: true }).eq("id", body.user);
      if (blocked.error) return json({ error: "Gagal mengunci akses selama reset." }, 500);
      const revoked = await admin.rpc("tm_revoke_sessions", { p_user: body.user });
      if (revoked.error) return json({ error: "Gagal mencabut sesi. Ulangi reset." }, 500);
      const password = temporaryPassword();
      const { error } = await admin.auth.admin.updateUserById(body.user, { password });
      if (error) return json({ error: "Gagal mengganti password. Ulangi reset." }, 500);
      return json({ password });
    }
    return json({ error: "Tindakan atau data tidak valid." }, 400);
  } catch {
    return json({ error: "Permintaan tidak dapat diproses." }, 500);
  }
});
