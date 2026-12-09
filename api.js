// ============================================================
//  DEHMAUNE LYSTE — api.js
//  GDBrowser (niveaux, joueurs, icônes) + rang Pointercrate
// ============================================================
const GDB = "https://gdbrowser.com";

// GDBrowser bloque parfois les requêtes venant d'autres sites (CORS).
// On essaie d'abord en direct, puis via deux "proxys" publics.
const PROXIES = [
  u => u,
  u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  u => `https://corsproxy.io/?${encodeURIComponent(u)}`,
];

async function fetchJSON(url, timeout = 9000) {
  for (const wrap of PROXIES) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(wrap(url), { signal: ctrl.signal });
      const text = (await res.text()).trim();
      clearTimeout(timer);
      if (text === "-1") return { ok: true, data: -1 };           // GDBrowser répond "-1" quand il ne trouve rien
      if (!res.ok) continue;
      return { ok: true, data: JSON.parse(text) };
    } catch { clearTimeout(timer); }
  }
  return { ok: false, data: null };
}

async function fetchText(url, timeout = 12000) {
  for (const wrap of PROXIES) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(wrap(url), { signal: ctrl.signal });
      const text = await res.text();
      clearTimeout(timer);
      if (res.ok && text) return text;
    } catch { clearTimeout(timer); }
  }
  return null;
}

// ── Difficultés ──────────────────────────────────────────────
// Un niveau est un DEMON s'il a 10 étoiles ou si sa difficulté contient "demon".
// Easy = 2★, Hard = 4-5★, Insane = 8-9★ sont des niveaux CLASSIQUES (1 point).
function classifyLevel(l) {
  const diff  = String(l.difficulty ?? "").toLowerCase();
  const stars = Number(l.stars) || 0;
  const isDemon = stars === 10 || diff.includes("demon");

  if (!isDemon) {
    const face = ["auto", "easy", "normal", "harder", "hard", "insane"].find(f => diff.includes(f)) ?? "na";
    const name = face === "na" ? "N/A" : face[0].toUpperCase() + face.slice(1);
    return { isDemon: false, key: null, face, label: `${name} · ${stars}★`, color: NON_DEMON.color };
  }
  // Pour un demon, on cherche le mot-clé dans tous les champs que GDBrowser peut remplir.
  const hint = `${diff} ${String(l.demonDifficulty ?? "").toLowerCase()} ${String(l.difficultyFace ?? "").toLowerCase()}`;
  const key = ["extreme", "insane", "medium", "easy", "hard"].find(k => hint.includes(k)) ?? "hard"; // "Demon" tout court = Hard Demon
  return { isDemon: true, key, face: `demon-${key}`, label: DIFFICULTIES[key].label, color: DIFFICULTIES[key].color };
}

// ── Rang Pointercrate ────────────────────────────────────────
// Au départ on utilise la copie de ratedplus.js. Ensuite le site essaie de relire
// la page pointercrate.com/ratedplus/ (au plus une fois par jour) ; si ça marche,
// la nouvelle liste remplace la copie. Si ça échoue, la copie reste utilisée.
const normName = s => norm(s).replace(/\s+/g, " ");
let PC_LIST = RATEDPLUS_TOP150.map(([rank, name, publisher]) => ({ rank, name, publisher }));
let PC_INFO = { live: false, date: PC_SNAPSHOT_DATE };
const getPCList = () => PC_LIST;
const getPCInfo = () => PC_INFO;

const PC_PAGE = "https://pointercrate.com/ratedplus/";
const PC_CACHE_KEY = "dl2_pc_cache";
const PC_TTL = 24 * 3600 * 1000;

// Lit le HTML de la page et en sort la liste, ou null si le résultat n'est pas cohérent
function parsePCHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const found = new Map();
  doc.querySelectorAll('a[href*="/ratedplus/permalink/"]').forEach(a => {
    const c = a.cloneNode(true);
    const pub = c.querySelector("i, em")?.textContent.trim() ?? "";
    c.querySelectorAll("i, em").forEach(x => x.remove());
    const m = c.textContent.replace(/\s+/g, " ").trim().match(/^#(\d+)\s*[-–]\s*(.+)$/);   // "#12 - Nom du niveau"
    if (!m) return;                                                // les niveaux "legacy" n'ont pas de rang
    const rank = Number(m[1]);
    if (rank > PC_TOP_LIMIT) return;
    if (!found.has(rank) || (!found.get(rank).publisher && pub)) found.set(rank, { rank, name: m[2].trim(), publisher: pub });
  });
  const list = [...found.values()].sort((x, y) => x.rank - y.rank);
  const coherent = list.length === PC_TOP_LIMIT && list.every((e, i) => e.rank === i + 1 && e.name && e.name.length <= 80);
  return coherent ? list : null;
}

function applyPC(list, timestamp) {
  PC_LIST = list;
  PC_INFO = { live: true, date: new Date(timestamp).toLocaleDateString("fr-FR") };
  if (typeof document !== "undefined") document.dispatchEvent(new CustomEvent("dl:pc"));
}

async function refreshPointercrate() {
  const cached = Store.get(PC_CACHE_KEY, null);
  if (cached?.list?.length === PC_TOP_LIMIT) {
    applyPC(cached.list, cached.t);
    if (Date.now() - cached.t < PC_TTL) return true;               // déjà à jour (moins de 24 h)
  }
  const html = await fetchText(PC_PAGE);
  const list = html && typeof DOMParser !== "undefined" ? parsePCHtml(html) : null;
  if (!list) return false;                                         // on garde la copie (ou le cache)
  Store.set(PC_CACHE_KEY, { t: Date.now(), list });
  applyPC(list, Date.now());
  return true;
}

function pcEntryOf(name, author) {
  const n = normName(name);
  const matches = PC_LIST.filter(e => normName(e.name) === n);
  if (!matches.length) return null;
  const byAuthor = matches.find(e => author && normName(e.publisher).includes(normName(author)));
  return byAuthor ?? matches[0];                                  // si deux niveaux ont le même nom, on compare l'auteur
}
// Clé stable d'un niveau du top 150 (indépendante du rang) ; on ajoute le publisher seulement si deux niveaux ont le même nom
const pcKey = e => PC_LIST.filter(x => normName(x.name) === normName(e.name)).length > 1
  ? `pc:${normName(e.name)}|${normName(e.publisher)}` : `pc:${normName(e.name)}`;

// ── Description d'un niveau (ce que l'interface affiche) ─────
function describeLevel(l) {
  const c = classifyLevel(l);
  const pcEntry = pcEntryOf(l.name, l.author), pcRank = pcEntry?.rank ?? null;
  return {
    ...c, pcRank,
    id: String(l.id ?? ""), name: l.name ?? "?", creator: l.author ?? "?", stars: l.stars ?? 0,
    points: scoreLevel({ isDemon: c.isDemon, key: c.key, pcRank }),
    levelKey: pcEntry ? pcKey(pcEntry) : (l.id ? `id:${l.id}` : `name:${normName(l.name)}`),
    source: pcRank ? "Pointercrate Rated+" : "GDBrowser",
  };
}

function describePC(e) {                                          // niveau pris directement dans le top 150
  const key = "extreme";
  return {
    isDemon: true, key, face: "demon-extreme", label: DIFFICULTIES[key].label, color: DIFFICULTIES[key].color,
    pcRank: e.rank, id: "", name: e.name, creator: e.publisher, stars: 10,
    points: scoreLevel({ isDemon: true, key, pcRank: e.rank }),
    levelKey: pcKey(e), source: "Pointercrate Rated+",
  };
}

// ── Recherches GDBrowser ─────────────────────────────────────
async function searchGDLevels(query, { page = 0, count = 10, diff = "", demon = "" } = {}) {
  let url = `${GDB}/api/search/${encodeURIComponent(query)}?type=0&count=${count}&page=${page}`;
  if (diff)  url += `&diff=${diff}`;
  if (demon) url += `&demonFilter=${demon}`;
  const r = await fetchJSON(url);
  return { ok: r.ok, levels: Array.isArray(r.data) ? r.data : [] };
}

async function lookupGDPlayer(name) {
  const r = await fetchJSON(`${GDB}/api/profile/${encodeURIComponent(name)}`);
  if (!r.ok) return { status: "unreachable" };
  if (!r.data || r.data === -1 || !r.data.username) return { status: "notfound" };
  return { status: "found", profile: r.data };
}

// ── Icônes de joueur ─────────────────────────────────────────
// GDBrowser dessine l'icône d'un joueur avec : /icon/<pseudo>?form=<forme>
// Attention : la forme "cube" s'appelle "icon" chez GDBrowser.
const ICON_FORMS = [
  { id: "icon", label: "Cube" }, { id: "ship", label: "Vaisseau" }, { id: "ball", label: "Boule" },
  { id: "ufo", label: "UFO" },   { id: "wave", label: "Wave" },     { id: "robot", label: "Robot" },
  { id: "spider", label: "Araignée" }, { id: "swing", label: "Swing" }, { id: "jetpack", label: "Jetpack" },
];
// Dessin d'une icône par GDBrowser. Avec le pseudo dans l'adresse, c'est GDBrowser qui va chercher le profil
// (et il échoue souvent : icône grise). On lui donne donc tout explicitement, comme sa propre page profil :
//   /icon/icon?form=ship&icon=<skin>&col1=<couleur 1>&col2=<couleur 2>&colg=<couleur glow>&glow=1
// (le mot « icon » dans l'adresse est littéral). Les valeurs viennent du profil du joueur.
function pickIconProfile(p) {
  const keys = ["icon", "ship", "ball", "ufo", "wave", "robot", "spider", "swing", "jetpack", "col1", "col2", "colG", "col3", "glow"];
  const out = {};
  keys.forEach(k => { if (p?.[k] !== undefined && p[k] !== null) out[k] = p[k]; });
  return out;
}
function gdIconUrl(username, form = "icon", icons = null) {
  const hasData = icons && (icons[form] !== undefined || icons.col1 !== undefined);
  if (!hasData) return `${GDB}/icon/${encodeURIComponent(username)}?form=${form}`;   // repli : GDBrowser cherche tout seul
  const q = [`form=${form}`];
  if (icons[form] !== undefined)  q.push(`icon=${encodeURIComponent(icons[form])}`);
  if (icons.col1 !== undefined)   q.push(`col1=${encodeURIComponent(icons.col1)}`);
  if (icons.col2 !== undefined)   q.push(`col2=${encodeURIComponent(icons.col2)}`);
  const g = icons.colG ?? icons.col3;
  if (g !== undefined && g !== icons.col2) q.push(`colg=${encodeURIComponent(g)}`);
  if (icons.glow) q.push("glow=1");
  return `${GDB}/icon/icon?${q.join("&")}`;
}

// ── Couleurs personnalisées ──────────────────────────────────
// GDBrowser n'applique pas toujours les couleurs du joueur. Le joueur peut donc choisir les siennes :
// on garde la forme et le skin dessinés par GDBrowser (rendu neutre) et on les TEINTE avec un filtre SVG
// (chaque canal rouge/vert/bleu est multiplié par la couleur choisie). La couleur secondaire sert de halo.
const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ""));

function ensureTintFilter(hex) {
  const id = "tint-" + hex.slice(1).toLowerCase();
  if (typeof document === "undefined" || document.getElementById(id)) return id;
  let defs = document.getElementById("tint-defs");
  if (!defs) {
    defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    defs.id = "tint-defs"; defs.setAttribute("width", "0"); defs.setAttribute("height", "0");
    defs.style.position = "absolute"; defs.setAttribute("aria-hidden", "true");
    document.body.appendChild(defs);
  }
  const [r, g, b] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3));
  defs.insertAdjacentHTML("beforeend", `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0"/></filter>`);
  return id;
}

// Si l'image ne charge pas, on affiche une pastille avec l'initiale
function avatarHTML(name, form = "icon", size = 48, icons = null) {
  const initial = esc((name || "?").trim().charAt(0).toUpperCase() || "?");
  const custom = icons?.custom && isHex(icons.custom.c1) && isHex(icons.custom.c2) ? icons.custom : null;
  // Avec des couleurs personnalisées : rendu neutre de GDBrowser (sans ses couleurs) + teinte
  const base = custom ? { ...icons, col1: undefined, col2: undefined, colG: undefined, col3: undefined, glow: false } : icons;
  const style = custom ? ` style="filter:url(#${ensureTintFilter(custom.c1)}) drop-shadow(0 0 3px ${custom.c2}) drop-shadow(0 0 1px ${custom.c2})"` : "";
  return `<img class="avatar" width="${size}" height="${size}" src="${esc(gdIconUrl(name, form, base))}" alt="" loading="lazy" data-initial="${initial}"${style} onerror="avatarFallback(this)">`;
}
function avatarFallback(img) {
  const d = document.createElement("div");
  d.className = "avatar avatar-fallback";
  d.style.width = d.style.height = img.width + "px";
  d.style.fontSize = Math.round(img.width * 0.5) + "px";
  d.textContent = img.dataset.initial;
  img.replaceWith(d);
}

// Petite icône de difficulté (si elle ne charge pas, elle disparaît)
const faceHTML = info => `<img class="dface" src="${GDB}/assets/difficulties/${esc(info.face)}.png" alt="" onerror="this.style.visibility='hidden'">`;
