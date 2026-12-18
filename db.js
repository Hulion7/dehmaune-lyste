// ============================================================
//  DEHMAUNE LYSTE — db.js
//  Tout ce qui lit / écrit dans la base Supabase (partagée entre tous les visiteurs)
//  Les règles de sécurité sont dans setup.sql (côté base, pas ici).
// ============================================================
const Cloud = (() => {
  const ready = typeof SUPABASE_URL === "string" && SUPABASE_URL.startsWith("https://") && !!SUPABASE_ANON_KEY && !!globalThis.supabase;
  const client = ready ? globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
  return { ready, client };
})();

const unwrap = ({ data, error }) => { if (error) throw error; return data; };
const PROFILE_COLS = "gd_name, form, icons";

const DB = (() => {
  let approvedCache = { t: 0, rows: null };                       // les complétions validées, gardées 20 s
  const invalidate = () => { approvedCache = { t: 0, rows: null }; };

  return {
    invalidate,

    // Classement public (joueurs avec au moins 1 point)
    async leaderboard() {
      const rows = unwrap(await Cloud.client.from("leaderboard").select("*"));
      Accounts.remember(rows);
      return rows;
    },
    // Tous les joueurs, même à 0 point (admin)
    async playerTotals() {
      return unwrap(await Cloud.client.from("player_totals").select("*").order("total_points", { ascending: false }));
    },
    // Complétions validées, avec le profil du joueur (pour afficher son icône)
    async approved() {
      if (approvedCache.rows && Date.now() - approvedCache.t < 20000) return approvedCache.rows;
      const base = "id, user_id, level_key, level_name, gd_id, difficulty, points, diff_label, attempts, video_url, created_at";
      const ask = cols => Cloud.client.from("submissions").select(`${cols}, profiles(${PROFILE_COLS})`).eq("status", "approved").order("created_at", { ascending: false });
      let res = await ask(`${base}, points_locked`);
      if (res.error && /points_locked/.test(res.error.message || "")) res = await ask(base);   // colonne pas encore créée : relance setup.sql
      const rows = unwrap(res);
      Accounts.remember(rows.map(r => r.profiles));
      approvedCache = { t: Date.now(), rows };
      return rows;
    },
    // Mes soumissions
    async mine(userId) {
      return unwrap(await Cloud.client.from("submissions").select("*").eq("user_id", userId).order("created_at", { ascending: false }));
    },
    async insertSubmission(row) {
      const { error } = await Cloud.client.from("submissions").insert(row);
      if (error) throw error;
      invalidate();
    },

    // ── Admin ──
    async byStatus(status) {
      return unwrap(await Cloud.client.from("submissions").select(`*, profiles(${PROFILE_COLS})`).eq("status", status).order("created_at", { ascending: false }));
    },
    async updateSubmission(id, patch) {
      const rows = unwrap(await Cloud.client.from("submissions").update(patch).eq("id", id).select("id"));
      if (!rows?.length) throw new Error("Action refusée (droits administrateur requis).");
      invalidate();
    },
    async addBonus(userId, amount) {
      const { error } = await Cloud.client.from("bonus").insert({ user_id: userId, amount });
      if (error) throw error;
    },
    async profiles() {
      return unwrap(await Cloud.client.from("profiles").select("gd_name, form, icons, gd_verified, is_admin, created_at").order("created_at", { ascending: false }));
    },
  };
})();
