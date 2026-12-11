// ============================================================
//  DEHMAUNE LYSTE — data.js
//  Utilitaires + barème de points. (Les données vivent dans Supabase : voir db.js)
// ============================================================

// ── Petits utilitaires ───────────────────────────────────────
const esc  = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s ?? "").trim().toLowerCase();          // "Dream " -> "dream"
const fmt  = n => Number(n || 0).toLocaleString("fr-FR");

// ── Barème de points ─────────────────────────────────────────
const DIFFICULTIES = {
  easy:    { label: "Easy Demon",    color: "#44ff88", points: 50   },
  medium:  { label: "Medium Demon",  color: "#44aaff", points: 150  },
  hard:    { label: "Hard Demon",    color: "#ffcc00", points: 300  },
  insane:  { label: "Insane Demon",  color: "#ff6600", points: 500  },
  extreme: { label: "Extreme Demon", color: "#ff2244", points: 1000 },
};
// Les niveaux non-demon ne peuvent pas être soumis : 0 point.
const NON_DEMON = { label: "Niveau classique", color: "#8888aa", points: 0 };

// Extreme Demons hors top 150 Pointercrate : 1000 pts s'ils sont dans le top 1000 de l'AREDL,
// 750 pts s'ils sont classés plus bas (position 1001 et au-delà).
const EXTREME_LOW = { topLimit: 1000, points: 750 };

// Paliers pour les Extreme Demons du top 150 Pointercrate :  [dernier rang du palier, points]
// (rang 1 → 3000 · rang 2 → 2400 · rang 3 → 2350 · 4-5 → 2300 · 6-10 → 2200 · 11-25 → 2000 ...)
const PC_TIERS = [[1, 3000], [2, 2400], [3, 2350], [5, 2300], [10, 2200], [25, 2000], [50, 1700], [100, 1300], [150, 1100]];

function pointercratePoints(rank) {
  for (const [maxRank, pts] of PC_TIERS) if (rank <= maxRank) return pts;
  return null;                                                    // au-delà du top 150
}

// info = { isDemon, key ("easy"…"extreme"), pcRank (rang Pointercrate ou null), aredlRank (rang AREDL ou null) }
function scoreLevel({ isDemon, key, pcRank, aredlRank }) {
  const pc = pcRank ? pointercratePoints(pcRank) : null;
  if (pc !== null) return pc;                                     // top 150 : points selon le rang
  if (!isDemon) return NON_DEMON.points;                          // niveau non-demon : non soumissible
  if (key === "extreme" && aredlRank > EXTREME_LOW.topLimit) return EXTREME_LOW.points;   // extreme sous le top 1000 AREDL
  return DIFFICULTIES[key]?.points ?? 0;                          // autres demons
}

function tierLabel(i) {
  const max = PC_TIERS[i][0], min = i === 0 ? 1 : PC_TIERS[i - 1][0] + 1;
  return min === max ? `Top ${max}` : `Top ${min} à ${max}`;
}

// ── Mémoire locale (sert seulement à garder le top 150 Pointercrate 24 h) ──
const Store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } },
  set(key, value)    { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
