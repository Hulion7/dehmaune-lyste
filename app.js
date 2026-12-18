// ============================================================
//  DEHMAUNE LYSTE — app.js
//  Interface : navigation, pages, formulaires, comptes, admin
//  (règles de points : data.js · API externes : api.js · base de données : db.js · comptes : accounts.js)
// ============================================================
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const safeUrl = u => (/^https?:\/\//i.test(u || "") ? u : null);   // évite les liens "javascript:"
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const frDate = d => new Date(d).toLocaleDateString("fr-FR");
const errorBox = e => `<div class="empty-state">Impossible de charger les données. ${esc(e?.message || "")}</div>`;
const notConfigured = () => `<div class="empty-state">La base de données n'est pas encore configurée (voir <b>config.js</b> et <b>EXPLICATIONS.md</b>).</div>`;

function toast(msg, type = "ok") {
  const t = $("#toast");
  t.textContent = msg; t.className = `toast show ${type}`;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 3200);
}
function setFeedback(el, type, msg) { el.textContent = msg; el.className = `submit-feedback ${type}`; }

// ============================================================
//  1. NAVIGATION  (une seule page HTML, on affiche une <section> à la fois)
// ============================================================
const SECTIONS = ["home", "list", "submit", "leaderboard", "account", "about", "admin"];

function showSection(name, updateHash = true) {
  if (!SECTIONS.includes(name)) name = "home";
  $$(".section").forEach(s => s.classList.toggle("active", s.id === `section-${name}`));
  $$(".nav-link").forEach(l => l.classList.toggle("active", l.dataset.section === name));
  $(".nav-link.active")?.scrollIntoView?.({ inline: "center", block: "nearest" });
  if (updateHash) { try { history.replaceState(null, "", `#${name}`); } catch {} }
  ({ home: renderHome, submit: renderSubmitGate, leaderboard: renderLeaderboard, account: renderAccount, admin: renderAdmin }[name])?.();
  window.scrollTo({ top: 0 });
}

function initRouter() {
  document.addEventListener("click", e => {                       // tout élément avec data-goto="page" est un lien interne
    const el = e.target.closest("[data-goto]");
    if (!el) return;
    e.preventDefault();
    showSection(el.dataset.goto);
  });
  const hash = location.hash.replace("#", "");
  showSection(SECTIONS.includes(hash) ? hash : "home", false);   // à l'ouverture : accueil
}

function updateNavAccount() {
  const acc = Accounts.current();
  $("#nav-account").innerHTML = acc ? `${Accounts.avatar(acc.gd_name, 22)}<span>${esc(acc.gd_name)}</span>` : "Compte";
  $("#home-account-btn").style.display = acc ? "none" : "";
  $("#nav-admin").style.display = acc?.is_admin ? "" : "none";   // l'onglet Admin n'apparaît que pour les admins
}

// ============================================================
//  2. ACCUEIL
// ============================================================
function pointsTableHTML() {
  const row = (label, pts) => `<li><span>${esc(label)}</span><b>${fmt(pts)} pts</b></li>`;
  const top = PC_TIERS.map((t, i) => row(tierLabel(i), t[1])).join("");
  const others = [
    ["Extreme Demon (top 1000 AREDL)", DIFFICULTIES.extreme.points], ["Extreme Demon sous le top 1000 AREDL", EXTREME_LOW.points], ["Insane Demon", DIFFICULTIES.insane.points],
    ["Hard Demon", DIFFICULTIES.hard.points], ["Medium Demon", DIFFICULTIES.medium.points],
    ["Easy Demon", DIFFICULTIES.easy.points],
  ].map(([l, p]) => row(l, p)).join("");
  return `<div class="pts-grid"><div><h4>Extreme Demons du top 150 Pointercrate</h4><ul class="pts-list">${top}</ul></div><div><h4>Tous les autres demons</h4><ul class="pts-list">${others}</ul></div></div>`;
}

async function renderHome() {
  const stat = (v, l) => `<div class="stat"><div class="stat-num">${v}</div><div class="stat-label">${l}</div></div>`;
  if (!Cloud.ready) { $("#home-stats").innerHTML = stat(0, "joueurs classés") + stat(0, "complétions validées") + stat(0, "points distribués"); $("#home-podium").innerHTML = notConfigured(); return; }
  try {
    const board = await DB.leaderboard();
    $("#home-stats").innerHTML = stat(fmt(board.length), "joueurs classés") + stat(fmt(board.reduce((s, p) => s + p.completions, 0)), "complétions validées") + stat(fmt(board.reduce((s, p) => s + p.total_points, 0)), "points distribués");
    $("#home-podium").innerHTML = board.length
      ? board.slice(0, 3).map((p, i) => `<div class="podium-card rank-${i + 1}" data-user="${p.id}" title="Voir le profil"><div class="podium-medal">${["🥇", "🥈", "🥉"][i]}</div>${Accounts.avatar(p.gd_name, 72)}<div class="podium-name">${esc(p.gd_name)}</div><div class="podium-pts">${fmt(p.total_points)} <small>pts</small></div></div>`).join("")
      : `<div class="empty-state">Le classement est vide. La première complétion validée prendra la tête.</div>`;
  } catch (e) { $("#home-podium").innerHTML = errorBox(e); }
}

// ============================================================
//  3. LISTE DES NIVEAUX  (recherche GDBrowser + top 150 Pointercrate)
// ============================================================
const listState = { q: "", page: 0, diff: "", demon: "", mode: "gdb", token: 0 };
const levelRegistry = new Map();                                  // levelKey -> infos (pour la fenêtre de détail)

async function completionCounts() {                               // niveau -> nombre de joueurs qui l'ont validé
  if (!Cloud.ready) return {};
  try {
    const m = {};
    (await DB.approved()).forEach(r => { m[r.level_key] = (m[r.level_key] || 0) + 1; });
    return m;
  } catch { return {}; }
}

function levelCardHTML(i, n, counts) {
  const done = counts[i.levelKey] || 0;
  const rankCol = i.pcRank && listState.mode === "pc" ? `#${i.pcRank}` : (i.id || "—");
  const pc = i.pcRank ? `<span class="pc-tag">PC #${i.pcRank}</span>` : (i.aredlRank ? `<span class="pc-tag aredl-tag">AREDL #${i.aredlRank}</span>` : "");
  const pts = i.isDemon
    ? `<div class="card-points"><span class="pts-num" style="color:${i.color}">${fmt(i.points)}</span><span class="pts-label">pts</span></div>`
    : `<div class="card-points"><span class="pts-label">non soumissible</span></div>`;
  return `<div class="level-card diff-${i.key ?? "normal"}" data-key="${esc(i.levelKey)}" style="animation-delay:${Math.min(n, 12) * 0.03}s">
    <div class="card-rank"><span class="card-id-num">${esc(rankCol)}</span></div>
    <div class="card-diff-icon-img">${faceHTML(i)}</div>
    <div class="card-body">
      <div class="card-name">${esc(i.name)} ${pc}</div>
      <div class="card-creator">par ${esc(i.creator)} · ${i.stars}★</div>
    </div>
    <div class="card-right">
      <div class="card-diff-badge" style="color:${i.color};border-color:${i.color}30;background:${i.color}12">${esc(i.label)}</div>
      ${pts}
    </div>
    <div class="card-completers-count">${done ? done + " ✓" : ""}</div>
    <div class="card-glow" style="background:radial-gradient(ellipse at right,${i.color}55 0%,transparent 70%)"></div>
  </div>`;
}

function renderLevels(infos, box, counts) {
  infos.forEach(i => levelRegistry.set(i.levelKey, i));
  box.insertAdjacentHTML("beforeend", infos.map((i, n) => levelCardHTML(i, n, counts)).join(""));
}

async function runList(reset) {
  const box = $("#demon-list-container"), more = $("#list-load-more"), hint = $("#list-hint"), spin = $("#list-spinner");
  const my = ++listState.token;
  if (reset) { box.innerHTML = ""; more.style.display = "none"; }

  // Mode « Top 150 Pointercrate » : la liste est déjà dans le navigateur
  if (listState.mode === "pc") {
    hint.style.display = "none";
    const q = normName(listState.q);
    const all = getPCList().filter(e => !q || normName(e.name).includes(q) || normName(e.publisher).includes(q));
    const shown = all.slice(0, (listState.page + 1) * 50);
    const counts = await completionCounts();
    if (my !== listState.token) return;
    box.innerHTML = "";
    if (!all.length) { box.innerHTML = `<div class="empty-state">Aucun niveau du top 150 ne correspond.</div>`; more.style.display = "none"; return; }
    renderLevels(shown.map(describePC), box, counts);
    more.style.display = shown.length < all.length ? "block" : "none";
    return;
  }

  // Mode GDBrowser : une lettre suffit
  if (!listState.q) { hint.style.display = ""; spin.style.display = "none"; return; }
  hint.style.display = "none";
  spin.style.display = "block";
  const [res, counts] = await Promise.all([searchGDLevels(listState.q, { page: listState.page, count: 10, diff: listState.diff, demon: listState.demon }), completionCounts()]);
  if (my !== listState.token) return;                             // une recherche plus récente a pris le relais
  spin.style.display = "none";
  if (!res.ok) { if (reset) box.innerHTML = `<div class="empty-state">GDBrowser ne répond pas. Réessaie dans un instant.</div>`; return; }
  if (!res.levels.length) { if (reset) box.innerHTML = `<div class="empty-state">Aucun résultat pour « ${esc(listState.q)} ».</div>`; more.style.display = "none"; return; }
  renderLevels(res.levels.map(describeLevel), box, counts);
  more.style.display = res.levels.length === 10 ? "block" : "none";
}

function initList() {
  const input = $("#list-search-input");
  input.addEventListener("input", debounce(() => { listState.q = input.value.trim(); listState.page = 0; runList(true); }, 400));
  $("#list-filters").addEventListener("click", e => {
    const b = e.target.closest(".filter-btn");
    if (!b) return;
    $$("#list-filters .filter-btn").forEach(x => x.classList.toggle("active", x === b));
    Object.assign(listState, { mode: b.dataset.mode, diff: b.dataset.diff || "", demon: b.dataset.demon || "", page: 0 });
    runList(true);
  });
  $("#load-more-btn").addEventListener("click", () => { listState.page++; runList(false); });
  $("#demon-list-container").addEventListener("click", e => {
    const card = e.target.closest(".level-card");
    if (card) openModal(levelRegistry.get(card.dataset.key));
  });
}

// ── Fenêtre de détail d'un niveau ────────────────────────────
async function openModal(info) {
  if (!info) return;
  $("#modal-level-name").textContent = info.name;
  $("#modal-creator").textContent = info.creator;
  $("#modal-position").textContent = info.pcRank ? `#${info.pcRank}` : "—";
  $("#modal-points").textContent = info.isDemon ? `${fmt(info.points)} pts` : "Non soumissible";
  const badge = $("#modal-diff-badge");
  badge.textContent = info.label;
  Object.assign(badge.style, { color: info.color, borderColor: info.color + "40", background: info.color + "18" });
  $("#modal-completions").textContent = "…";
  $("#modal-completers-list").innerHTML = `<p class="no-completers">Chargement…</p>`;
  $("#modal-overlay").classList.add("active");
  document.body.style.overflow = "hidden";

  let done = [];
  try { done = Cloud.ready ? (await DB.approved()).filter(r => r.level_key === info.levelKey) : []; } catch {}
  $("#modal-completions").textContent = done.length;
  $("#modal-completers-list").innerHTML = done.length
    ? done.map(r => { const n = r.profiles?.gd_name ?? "?"; return `<div class="completer-row">${Accounts.avatar(n, 28)}<span class="completer-name">${esc(n)}</span><span class="completer-meta">${frDate(r.created_at)}${r.attempts ? ` · ${fmt(r.attempts)} essais` : ""}</span>${safeUrl(r.video_url) ? `<a class="completer-video" href="${esc(r.video_url)}" target="_blank" rel="noopener noreferrer">▶</a>` : ""}</div>`; }).join("")
    : `<p class="no-completers">Personne n'a encore validé ce niveau.</p>`;
}
function closeModal() { $("#modal-overlay").classList.remove("active"); document.body.style.overflow = ""; }
function initModal() {
  $("#modal-close").addEventListener("click", closeModal);
  $("#modal-overlay").addEventListener("click", e => { if (e.target === e.currentTarget) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { closeModal(); closePlayer(); } });
  $("#pm-close").addEventListener("click", closePlayer);
  $("#pm-overlay").addEventListener("click", onProfileAdminClick);
  $("#pm-overlay").addEventListener("click", e => { if (e.target === e.currentTarget) closePlayer(); });
  const openFrom = e => { if (e.target.closest("a")) return; const c = e.target.closest("[data-user]"); if (c) openPlayer(c.dataset.user); };
  $("#leaderboard-container").addEventListener("click", openFrom);
  $("#home-podium").addEventListener("click", openFrom);
}

function renderAredlSource() {
  const a = getAredlInfo();
  $("#aredl-source").textContent = a.loaded
    ? `AREDL synchronisée le ${a.date} (${fmt(a.count)} niveaux) : les Extreme Demons au-delà de la 1000e place valent ${fmt(EXTREME_LOW.points)} pts.`
    : `AREDL indisponible pour l'instant : les Extreme Demons hors top 150 valent ${fmt(DIFFICULTIES.extreme.points)} pts par défaut (l'admin peut corriger).`;
}

function renderPCSource() {
  const i = getPCInfo();
  $("#pc-source").textContent = i.live ? `Top 150 synchronisé avec Pointercrate le ${i.date}.` : `Top 150 : copie du ${i.date} (synchronisation automatique indisponible pour l'instant).`;
  $("#about-pc-date").textContent = i.live ? `synchronisé le ${i.date}` : `copie du ${i.date}`;
}

// ============================================================
//  4. SOUMISSION  (réservée aux comptes connectés, demons uniquement)
// ============================================================
let selectedLevel = null;
let submitToken = 0;
const submitResults = new Map();

function renderSubmitGate() {
  const acc = Accounts.current();
  $("#submit-gate").style.display = acc ? "none" : "";
  $("#submit-form-wrap").style.display = acc ? "" : "none";
  if (acc) $("#submit-as").innerHTML = `${Accounts.avatar(acc.gd_name, 44)}<div><div class="sa-label">Soumission au nom de</div><div class="sa-name">${esc(acc.gd_name)}</div></div>`;
}

async function searchLevelForSubmit(q) {
  const box = $("#level-search-results"), spin = $("#level-search-spinner");
  const my = ++submitToken;
  const items = [], seen = new Set();
  const add = info => { if (!seen.has(info.levelKey)) { seen.add(info.levelKey); items.push(info); } };

  const nq = normName(q);                                         // 1) top 150 Pointercrate : instantané
  getPCList().filter(e => normName(e.name).includes(nq)).slice(0, 5).forEach(e => add(describePC(e)));
  const res = await searchGDLevels(q, { count: 15, diff: "-2" }); // 2) demons uniquement (diff=-2) via GDBrowser
  if (my !== submitToken) return;
  res.levels.map(describeLevel).filter(i => i.isDemon).forEach(add);   // les niveaux non-demon sont ignorés
  spin.style.display = "none";

  if (!items.length) {
    box.innerHTML = `<div class="sr-empty">${res.ok ? `Aucun demon trouvé pour « ${esc(q)} ». Seuls les demons peuvent être soumis.` : "GDBrowser ne répond pas. Réessaie dans un instant."}</div>`;
    box.style.display = "block";
    return;
  }
  submitResults.clear();
  items.slice(0, 12).forEach(i => submitResults.set(i.levelKey, i));
  box.innerHTML = [...submitResults.values()].map(i => `<div class="sr-item" data-key="${esc(i.levelKey)}">
      <span class="sr-thumb">${faceHTML(i)}</span>
      <div class="sr-info"><span class="sr-name">${esc(i.name)}</span><span class="sr-author">par ${esc(i.creator)}</span></div>
      <span class="sr-diff-label" style="color:${i.color}">${esc(i.label)}</span>
      ${i.pcRank ? `<span class="sr-pcrank">PC #${i.pcRank}</span>` : ""}
      <span class="sr-pts-tag" style="color:${i.color}">${fmt(i.points)} pts</span>
    </div>`).join("");
  box.style.display = "block";
}

function selectLevel(info) {
  selectedLevel = info;
  $("#level-search-results").style.display = "none";
  $("#level-search-input").value = info.name;
  $("#slc-face").innerHTML = faceHTML(info);
  $("#slc-name").textContent = info.name;
  $("#slc-creator").textContent = `par ${info.creator}`;
  $("#slc-pts").style.color = info.color;
  $("#slc-pts").textContent = `${fmt(info.points)} pts`;
  $("#selected-level-card").style.display = "flex";

  $("#preview-name").textContent = info.name;
  $("#preview-diff").textContent = info.label;   $("#preview-diff").style.color = info.color;
  $("#preview-pts").textContent = fmt(info.points); $("#preview-pts").style.color = info.color;
  $("#formula-source").textContent = info.source + (info.pcRank ? ` · rang ${info.pcRank}` : info.aredlRank ? ` · rang ${info.aredlRank}` : "") + (info.provisional ? " · rang AREDL indisponible, points provisoires" : "");
  $("#formula-diff-label").textContent = info.label;
  $("#formula-total").textContent = `${fmt(info.points)} pts`;
}

function clearSelectedLevel(resetInput = true) {
  selectedLevel = null;
  $("#selected-level-card").style.display = "none";
  if (resetInput) $("#level-search-input").value = "";
  $("#preview-name").textContent = "Choisis un niveau";
  ["#preview-diff", "#preview-pts"].forEach(s => $(s).style.color = "");
  $("#preview-diff").textContent = "—"; $("#preview-pts").textContent = "0";
  ["#formula-source", "#formula-diff-label", "#formula-total"].forEach(s => $(s).textContent = "—");
}

async function handleSubmit() {
  const fb = $("#submit-feedback"), acc = Accounts.current(), btn = $("#submit-completion");
  if (!acc) return setFeedback(fb, "error", "Connecte-toi pour soumettre.");
  if (!selectedLevel) return setFeedback(fb, "error", "Choisis un niveau dans la liste des résultats.");
  if (!selectedLevel.isDemon) return setFeedback(fb, "error", "Seuls les niveaux Demon peuvent être soumis.");
  const url = $("#video-url").value.trim();
  if (url && !safeUrl(url)) return setFeedback(fb, "error", "Le lien vidéo doit commencer par http:// ou https://");

  const file = $("#video-file")?.files[0];
  btn.disabled = true;
  try {
    await DB.insertSubmission({
      user_id: acc.id, player_name: acc.gd_name,
      level_key: selectedLevel.levelKey, level_name: selectedLevel.name, gd_id: selectedLevel.id || null,
      difficulty: selectedLevel.key ?? "classic", diff_label: selectedLevel.label,
      points: selectedLevel.points, pc_rank: selectedLevel.pcRank || null,
      video_url: url || null, video_file_name: file?.name || null,
      attempts: parseInt($("#attempts").value) || null, message: $("#submit-message").value.trim() || null,
    });
  } catch (e) {
    btn.disabled = false;
    return setFeedback(fb, "error", e.code === "23505" ? "Tu as déjà une demande en attente ou validée pour ce niveau." : `Envoi impossible : ${e.message}`);
  }
  btn.disabled = false;
  setFeedback(fb, "success", `Demande envoyée pour « ${selectedLevel.name} » (${fmt(selectedLevel.points)} pts). Elle apparaîtra dans ton profil dès qu'un admin l'aura validée.`);
  ["#video-url", "#attempts", "#submit-message", "#video-file"].forEach(s => { if ($(s)) $(s).value = ""; });
  $("#video-file-name").textContent = "Aucun fichier choisi";
  clearSelectedLevel(true);
}

function initSubmit() {
  const input = $("#level-search-input"), box = $("#level-search-results");
  const search = debounce(searchLevelForSubmit, 400);
  input.addEventListener("input", () => {
    clearSelectedLevel(false);
    const q = input.value.trim();
    if (!q) { box.style.display = "none"; $("#level-search-spinner").style.display = "none"; return; }
    $("#level-search-spinner").style.display = "block";
    search(q);
  });
  box.addEventListener("click", e => { const it = e.target.closest(".sr-item"); if (it) selectLevel(submitResults.get(it.dataset.key)); });
  document.addEventListener("click", e => { if (!e.target.closest(".level-search-wrapper")) box.style.display = "none"; });
  $("#slc-clear").addEventListener("click", () => { clearSelectedLevel(true); input.focus(); });

  $("#vit-url-btn").addEventListener("click", () => toggleVideoMode("url"));
  $("#vit-file-btn").addEventListener("click", () => toggleVideoMode("file"));
  $("#video-file").addEventListener("change", e => {
    const f = e.target.files[0];
    $("#video-file-name").textContent = f ? `${f.name} (${(f.size / 1048576).toFixed(1)} Mo)` : "Aucun fichier choisi";
  });
  $("#submit-completion").addEventListener("click", handleSubmit);
}
function toggleVideoMode(mode) {
  $("#vit-url-btn").classList.toggle("active", mode === "url");
  $("#vit-file-btn").classList.toggle("active", mode === "file");
  $("#video-url").style.display = mode === "url" ? "" : "none";
  $("#video-file-wrap").style.display = mode === "file" ? "" : "none";
}

// ============================================================
//  5. CLASSEMENT
// ============================================================
async function renderLeaderboard() {
  const box = $("#leaderboard-container");
  if (!Cloud.ready) { box.innerHTML = notConfigured(); return; }
  try {
    const [board, approved] = await Promise.all([DB.leaderboard(), DB.approved()]);
    if (!board.length) { box.innerHTML = `<div class="empty-state">Personne n'est classé pour l'instant. Soumets une complétion pour ouvrir le classement.</div>`; return; }
    box.innerHTML = board.map((p, i) => {
      const rank = i + 1, all = approved.filter(r => r.user_id === p.id);
      const pills = all.slice(0, 5).map(c => {
        const inner = `<span class="pill-name">${esc(c.level_name)}</span><b>+${fmt(c.points)}</b>`;
        return safeUrl(c.video_url)                                // complétion avec vidéo : pastille cliquable
          ? `<a class="comp-pill pill-video" href="${esc(c.video_url)}" target="_blank" rel="noopener noreferrer" title="Voir la vidéo"><span class="pill-play">▶</span>${inner}</a>`
          : `<span class="comp-pill">${inner}</span>`;
      }).join("");
      const more = all.length > 5 ? `<span class="comp-pill pill-more">+${all.length - 5} autres</span>` : "";
      const bonus = p.bonus ? `<span class="comp-pill bonus-pill">Bonus <b>${p.bonus > 0 ? "+" : ""}${fmt(p.bonus)}</b></span>` : "";
      return `<div class="player-card clickable ${rank <= 3 ? "rank-" + rank : ""}" data-user="${p.id}" title="Voir le profil" style="animation-delay:${Math.min(i, 12) * 0.04}s">
        <div class="player-rank-badge">${["🥇", "🥈", "🥉"][i] ?? "#" + rank}</div>
        ${Accounts.avatar(p.gd_name, 52)}
        <div class="player-info"><div class="player-name">${esc(p.gd_name)}</div><div class="player-recent">${pills}${more}${bonus}</div></div>
        <div class="player-points"><span class="player-pts-num">${fmt(p.total_points)}</span><span class="player-pts-label">points</span></div>
      </div>`;
    }).join("");
  } catch (e) { box.innerHTML = errorBox(e); }
}

// ── Fenêtre « profil d'un joueur » : toutes ses complétions avec leurs vidéos ──
let pmUser = null;
async function openPlayer(userId) {
  pmUser = userId;
  $("#pm-overlay").classList.add("active");
  document.body.style.overflow = "hidden";
  $("#pm-head").innerHTML = "";
  $("#pm-list").innerHTML = `<p class="no-completers">Chargement…</p>`;
  try {
    const [board, approved] = await Promise.all([DB.leaderboard(), DB.approved()]);
    const i = board.findIndex(p => p.id === userId), p = board[i];
    if (!p) { $("#pm-list").innerHTML = `<p class="no-completers">Ce joueur n'est pas (ou plus) classé.</p>`; return; }
    const mine = approved.filter(r => r.user_id === userId), adm = Accounts.isAdmin();
    $("#pm-head").innerHTML = `${Accounts.avatar(p.gd_name, 84)}<div class="ph-info"><h2>${esc(p.gd_name)}</h2>
      <div class="ph-stats"><div><b>${fmt(p.total_points)}</b><span>points</span></div><div><b>#${i + 1}</b><span>classement</span></div><div><b>${p.completions}</b><span>complétions</span></div></div>
      ${adm ? `<button type="button" class="pm-btn pm-all" data-pm="auto-all" title="Recalcule toutes les complétions non verrouillées selon les classements actuels">↻ Recalculer tout le profil</button>` : ""}</div>`;
    const rows = mine.map(r => {
      const auto = adm ? recomputePoints(r) : null;
      const controls = adm ? `<div class="pm-admin"><input type="number" class="pm-pts-input" value="${Number(r.points) || 0}" min="0" max="5000" aria-label="Points de ce niveau">
          <button type="button" class="pm-btn" data-pm="save">Enregistrer</button>
          <button type="button" class="pm-btn" data-pm="auto" title="${auto === null ? "Recalcul impossible pour ce niveau" : `Recalculer selon le barème actuel : ${fmt(auto)} pts`}">↻</button>
          ${r.points_locked ? `<span class="pm-lock" title="Points fixés à la main : le recalcul automatique les ignore">🔒</span>` : ""}</div>` : "";
      return `<div class="completer-row pm-row" data-sub="${r.id}"><div class="pm-level"><span class="completer-name">${esc(r.level_name)}</span><span class="completer-meta">${esc(r.diff_label || "")} · ${frDate(r.created_at)}${r.attempts ? ` · ${fmt(r.attempts)} essais` : ""}</span></div>
        <b class="pm-pts">+${fmt(r.points)}</b>${safeUrl(r.video_url) ? `<a class="completer-video" href="${esc(r.video_url)}" target="_blank" rel="noopener noreferrer" title="Voir la vidéo">▶ Vidéo</a>` : `<span class="pm-novideo">pas de vidéo</span>`}${controls}</div>`;
    });
    if (p.bonus) rows.push(`<div class="completer-row"><div class="pm-level"><span class="completer-name">Bonus décidé par un admin</span></div><b class="pm-pts">${p.bonus > 0 ? "+" : ""}${fmt(p.bonus)}</b></div>`);
    $("#pm-list").innerHTML = rows.join("") || `<p class="no-completers">Aucune complétion validée.</p>`;
  } catch (e) { $("#pm-list").innerHTML = errorBox(e); }
}

// Actions admin dans la fenêtre profil : enregistrer / recalculer les points d'un niveau
async function onProfileAdminClick(e) {
  const b = e.target.closest("[data-pm]");
  if (!b || !Accounts.isAdmin()) return;
  b.disabled = true;
  try {
    const approved = await DB.approved();
    if (b.dataset.pm === "save") {
      const row = b.closest("[data-sub]"), n = parseInt(row.querySelector(".pm-pts-input").value);
      if (!(n >= 0 && n <= 5000)) throw new Error("Entre un nombre de points entre 0 et 5000.");
      await DB.updateSubmission(Number(row.dataset.sub), { points: n, points_locked: true });
      toast("Points enregistrés (verrouillés : le recalcul automatique les ignore)");
    } else if (b.dataset.pm === "auto") {
      const sub = approved.find(r => r.id === Number(b.closest("[data-sub]").dataset.sub)), np = sub ? recomputePoints(sub) : null;
      if (np === null) throw new Error("Impossible de recalculer ce niveau (rang inconnu : identifiant du niveau ou AREDL indisponible).");
      await DB.updateSubmission(sub.id, { points: np, points_locked: false });
      toast(`Recalculé : ${fmt(np)} pts`);
    } else if (b.dataset.pm === "auto-all") {
      const todo = approved.filter(r => r.user_id === pmUser && !r.points_locked).map(r => ({ r, np: recomputePoints(r) })).filter(x => x.np !== null && x.np !== Number(x.r.points));
      await Promise.all(todo.map(x => DB.updateSubmission(x.r.id, { points: x.np })));
      toast(todo.length ? `${todo.length} complétion(s) mise(s) à jour` : "Tout est déjà à jour");
    }
  } catch (err) { toast(err.message || "Action impossible", "err"); }
  DB.invalidate(); openPlayer(pmUser); renderLeaderboard(); renderHome();
  if ($(".section.active")?.id === "section-admin") renderAdmin();
}
function closePlayer() { $("#pm-overlay").classList.remove("active"); if (!$("#modal-overlay").classList.contains("active")) document.body.style.overflow = ""; }

// ============================================================
//  6. COMPTE (connexion, création, mot de passe oublié, paramètres)
// ============================================================
let regState = { verified: false, name: "", form: "icon", icons: null };
let settingsForm = "icon", settingsLook = null;   // choix en cours dans « Mon icône »

// Grille de choix d'icône (cube, vaisseau, boule…) : les images viennent de GDBrowser
function renderIconPicker(el, name, selected, onPick, icons = null) {
  el.innerHTML = ICON_FORMS.map(f => `<button type="button" class="icon-tile${f.id === selected ? " active" : ""}" data-form="${f.id}" title="${f.label}">
      ${name ? avatarHTML(name, f.id, 44, icons) : `<div class="avatar avatar-fallback" style="width:44px;height:44px">?</div>`}<span>${f.label}</span></button>`).join("");
  el.onclick = e => {
    const b = e.target.closest(".icon-tile");
    if (!b) return;
    $$(".icon-tile", el).forEach(t => t.classList.toggle("active", t === b));
    onPick(b.dataset.form);
  };
}
const renderRegIcons = () => renderIconPicker($("#reg-icons"), (regState.verified ? regState.name : $("#reg-gdname").value).trim(), regState.form, f => regState.form = f, regState.verified ? regState.icons : null);

function setAuthTab(mode) {
  $$(".auth-tab").forEach(t => t.classList.toggle("active", t.dataset.auth === mode));
  ["login", "register", "forgot"].forEach(m => $(`#${m}-form`).classList.toggle("active", m === mode));
  if (mode === "register") renderRegIcons();
}

async function refreshMyIcons(silent) {
  const acc = Accounts.current();
  if (!acc) return;
  const r = await lookupGDPlayer(acc.gd_name);
  if (r.status !== "found") { if (!silent) toast("GDBrowser ne répond pas. Réessaie plus tard.", "err"); return; }
  const res = await Accounts.setIcons({ ...pickIconProfile(r.profile), ...(acc.icons?.look ? { look: acc.icons.look } : {}) });   // déclenche le rafraîchissement de l'affichage
  if (!silent) toast(res.ok ? "Icône mise à jour depuis Geometry Dash" : res.error, res.ok ? "ok" : "err");
}

async function verifyGDName() {
  const name = $("#reg-gdname").value.trim(), st = $("#reg-status");
  if (!name) { st.className = "reg-status error"; st.textContent = "Entre ton pseudo Geometry Dash."; return "empty"; }
  st.className = "reg-status"; st.textContent = "Recherche du compte sur GDBrowser…";
  const r = await lookupGDPlayer(name);
  if (r.status === "found") {
    regState = { ...regState, verified: true, name: r.profile.username, icons: pickIconProfile(r.profile) };
    $("#reg-gdname").value = r.profile.username;
    st.className = "reg-status ok";
    st.innerHTML = `Compte trouvé : <b>${esc(r.profile.username)}</b> · ${fmt(r.profile.stars)} ★ · ${fmt(r.profile.demons)} demons`;
    renderRegIcons();
  } else if (r.status === "notfound") {
    regState.verified = false;
    st.className = "reg-status error"; st.textContent = "Aucun joueur Geometry Dash avec ce pseudo. Vérifie l'orthographe.";
  } else {
    regState.verified = false;
    st.className = "reg-status warn"; st.textContent = "GDBrowser ne répond pas. Tu peux continuer : le pseudo sera marqué « non confirmé ».";
  }
  return r.status;
}

function renderSettingsPicker() {
  const acc = Accounts.current();
  if (!acc) return;
  renderIconPicker($("#set-icons"), acc.gd_name, settingsForm, f => { settingsForm = f; }, { ...(acc.icons || {}), look: settingsLook || undefined });
}
// Remplit les champs de réglage à partir d'un « look » enregistré
function fillLookInputs(look) {
  $(`input[name=icon-style][value=${look?.mode ?? "gd"}]`).checked = true;
  $("#set-c1").value = look?.c1 ?? "#7dff00";  $("#set-c2").value = look?.c2 ?? "#00d5ff";
  $("#set-pg-on").checked = !!look?.pg;        $("#set-pg").value = look?.pg ?? "#00d5ff";
  $("#set-fg-on").checked = !!look?.fg;        $("#set-fg").value = look?.fg ?? "#8844ff";
}
// Lit les champs, met à jour l'aperçu en direct
function readLook() {
  const mode = $("input[name=icon-style]:checked")?.value ?? "gd";
  settingsLook = { mode, c1: $("#set-c1").value, c2: $("#set-c2").value, pg: $("#set-pg-on").checked ? $("#set-pg").value : null, fg: $("#set-fg-on").checked ? $("#set-fg").value : null };
  $("#color-pickers").classList.toggle("off", mode === "gd");
  renderSettingsPicker();
}

async function renderAccount() {
  const acc = Accounts.current(), recovering = Accounts.isRecovering();
  $("#recovery-card").style.display = recovering ? "" : "none";
  $("#account-guest").style.display = acc || recovering ? "none" : "";
  $("#account-user").style.display  = acc && !recovering ? "" : "none";
  $("#cloud-off").style.display = Cloud.ready ? "none" : "";
  if (recovering) return;
  if (!acc) { renderRegIcons(); return; }

  settingsForm = acc.form;
  fillLookInputs(lookOf(acc.icons)); readLook();
  $("#profile-head").innerHTML = `${Accounts.avatar(acc.gd_name, 96)}
    <div class="ph-info"><h2>${esc(acc.gd_name)}</h2>
      <div class="ph-meta">${esc(Accounts.email() || "")} · pseudo ${acc.gd_verified ? "confirmé sur GDBrowser" : "non confirmé"}${acc.is_admin ? " · administrateur" : ""}</div>
      <div class="ph-stats" id="ph-stats"></div></div>`;
  if (!acc.icons && !renderAccount._tried) { renderAccount._tried = true; refreshMyIcons(true); }   // récupère skins et couleurs si on ne les a pas

  try {
    const [board, mine] = await Promise.all([DB.leaderboard(), DB.mine(acc.id)]);
    const i = board.findIndex(p => p.id === acc.id), me = board[i];
    $("#ph-stats").innerHTML = `<div><b>${fmt(me?.total_points)}</b><span>points</span></div><div><b>${i >= 0 ? "#" + (i + 1) : "—"}</b><span>classement</span></div><div><b>${me?.completions ?? 0}</b><span>complétions</span></div>`;
    const tag = { pending: `<span class="my-tag wait">en attente</span>`, rejected: `<span class="my-tag">refusée</span>` };
    const rows = mine.filter(s => s.status !== "rejected").map(s => `<div class="my-row"><span>${esc(s.level_name)}</span>${tag[s.status] ?? `<span class="my-tag">${frDate(s.created_at)}</span>`}<b>${s.status === "approved" ? "+" : ""}${fmt(s.points)} pts</b>${safeUrl(s.video_url) ? `<a class="completer-video" href="${esc(s.video_url)}" target="_blank" rel="noopener noreferrer" title="Voir la vidéo">▶</a>` : ""}</div>`);
    $("#my-completions").innerHTML = rows.length ? rows.join("") : `<div class="empty-state">Aucune complétion pour l'instant. <a href="#submit" data-goto="submit">Soumets ton premier niveau.</a></div>`;
  } catch (e) { $("#my-completions").innerHTML = errorBox(e); }
}

function initAccount() {
  $$(".auth-tab").forEach(t => t.addEventListener("click", () => setAuthTab(t.dataset.auth)));
  $("#forgot-link").addEventListener("click", () => setAuthTab("forgot"));
  $("#forgot-back").addEventListener("click", () => setAuthTab("login"));

  $("#login-form").addEventListener("submit", async e => {
    e.preventDefault();
    const fb = $("#login-feedback"), r = await Accounts.login($("#login-id").value, $("#login-pw").value);
    if (!r.ok) return setFeedback(fb, "error", r.error);
    e.target.reset(); fb.textContent = ""; fb.className = "submit-feedback";
    toast("Connecté");
  });

  $("#forgot-form").addEventListener("submit", async e => {
    e.preventDefault();
    const fb = $("#forgot-feedback"), r = await Accounts.requestReset($("#forgot-email").value);
    setFeedback(fb, r.ok ? "success" : "error", r.ok ? "Si ce compte existe, un email avec un lien de réinitialisation vient d'être envoyé." : r.error);
  });

  $("#recovery-form").addEventListener("submit", async e => {
    e.preventDefault();
    const fb = $("#recovery-feedback");
    if ($("#rec-pw").value !== $("#rec-pw2").value) return setFeedback(fb, "error", "Les deux mots de passe ne sont pas identiques.");
    const r = await Accounts.setNewPassword($("#rec-pw").value);
    if (!r.ok) return setFeedback(fb, "error", r.error);
    e.target.reset(); toast("Mot de passe modifié"); renderAccount();
  });

  $("#reg-check").addEventListener("click", verifyGDName);
  $("#reg-gdname").addEventListener("input", debounce(() => { regState.verified = false; renderRegIcons(); }, 600));
  $("#register-form").addEventListener("submit", async e => {
    e.preventDefault();
    const fb = $("#register-feedback"), btn = e.submitter;
    if ($("#reg-pw").value !== $("#reg-pw2").value) return setFeedback(fb, "error", "Les deux mots de passe ne sont pas identiques.");
    btn.disabled = true;
    const typed = $("#reg-gdname").value;
    const status = regState.verified && norm(regState.name) === norm(typed) ? "found" : await verifyGDName();
    if (status === "notfound" || status === "empty") { btn.disabled = false; return setFeedback(fb, "error", "Ce pseudo n'existe pas sur Geometry Dash."); }
    const r = await Accounts.register({ gdName: regState.verified ? regState.name : typed, email: $("#reg-email").value, password: $("#reg-pw").value, form: regState.form, gdVerified: status === "found", gdIcons: regState.verified ? regState.icons : null });
    btn.disabled = false;
    if (!r.ok) return setFeedback(fb, "error", r.error);
    e.target.reset(); regState = { verified: false, name: "", form: "icon", icons: null }; $("#reg-status").textContent = "";
    if (r.needsConfirm) setFeedback(fb, "success", "Compte créé. Un email de confirmation vient de t'être envoyé : clique sur le lien, puis connecte-toi.");
    else { fb.textContent = ""; fb.className = "submit-feedback"; toast("Compte créé. Bienvenue !"); }
  });

  $("#logout-btn").addEventListener("click", async () => { await Accounts.logout(); toast("Déconnecté"); });

  $("#set-icon-refresh").addEventListener("click", () => refreshMyIcons(false));
  $$("#set-style-box input").forEach(el => el.addEventListener("input", debounce(readLook, 120)));
  $("#set-icon-save").addEventListener("click", async () => {
    const r = await Accounts.saveAppearance({ form: settingsForm, look: settingsLook });
    setFeedback($("#set-icon-feedback"), r.ok ? "success" : "error", r.ok ? "Icône enregistrée." : r.error);
  });

  $("#pw-form").addEventListener("submit", async e => {
    e.preventDefault();
    const fb = $("#pw-feedback");
    if ($("#pw-new").value !== $("#pw-new2").value) return setFeedback(fb, "error", "Les deux nouveaux mots de passe ne sont pas identiques.");
    const r = await Accounts.changePassword($("#pw-old").value, $("#pw-new").value);
    if (!r.ok) return setFeedback(fb, "error", r.error);
    e.target.reset(); setFeedback(fb, "success", "Mot de passe modifié.");
  });
}

// ============================================================
//  7. ADMIN  (réservé aux comptes dont « is_admin » vaut vrai dans la base)
// ============================================================
function subCardHTML(s, status) {
  const color = DIFFICULTIES[s.difficulty]?.color ?? NON_DEMON.color;
  const name = s.profiles?.gd_name ?? s.player_name;
  const video = safeUrl(s.video_url) ? `<a class="sub-video-link" href="${esc(s.video_url)}" target="_blank" rel="noopener noreferrer">▶ Voir la vidéo</a>`
    : s.video_file_name ? `<span class="sub-video-link sub-video-file">📎 ${esc(s.video_file_name)}</span>` : `<span class="sub-no-video">Pas de vidéo</span>`;
  const suggested = status === "pending" ? recomputePoints(s) : null;   // points d'après les classements actuels
  const actions = status === "pending"
    ? `<div class="sub-actions"><label class="pts-edit">Points <input type="number" class="sub-pts-input" value="${suggested ?? (Number(s.points) || 0)}" min="0"></label>
         <button class="approve-btn" data-act="approve" data-id="${s.id}">✓ Approuver</button><button class="reject-btn" data-act="reject" data-id="${s.id}">✕ Refuser</button></div>`
    : status === "approved"
      ? `<div class="sub-actions"><button class="revoke-btn" data-act="revoke" data-id="${s.id}">↩ Révoquer</button></div><div class="sub-status approved-tag">✓ Approuvée</div>`
      : `<div class="sub-status rejected-tag">✕ Refusée</div>`;
  return `<div class="submission-card status-${status}" data-id="${s.id}">
    <div class="sub-header">
      <span class="sub-player">${esc(name)}</span><span class="sub-level">${esc(s.level_name)}</span>
      <span class="sub-diff-badge" style="color:${color};border-color:${color}40;background:${color}15">${esc(s.diff_label || s.difficulty)}</span>
      <span class="sub-pts">${fmt(s.points)} pts${s.points_locked ? " 🔒" : ""}</span><span class="sub-date">${frDate(s.created_at)}</span>
    </div>
    <div class="sub-body">${video}${s.attempts ? `<span class="sub-meta">${fmt(s.attempts)} essais</span>` : ""}${s.message ? `<span class="sub-message">« ${esc(s.message)} »</span>` : ""}</div>
    ${actions}</div>`;
}

let adminPending = [], adminStale = [];

async function renderAdmin() {
  const acc = Accounts.current(), allowed = !!acc?.is_admin;
  $("#admin-login-wall").style.display = allowed ? "none" : "";
  $("#admin-dashboard").style.display = allowed ? "" : "none";
  if (!allowed) {
    $("#admin-wall-msg").textContent = !Cloud.ready ? "La base de données n'est pas configurée." : acc ? "Ton compte n'a pas les droits administrateur." : "Connecte-toi avec ton compte administrateur.";
    return;
  }
  try {
    const [pending, approved, rejected, totals, profiles] = await Promise.all([DB.byStatus("pending"), DB.byStatus("approved"), DB.byStatus("rejected"), DB.playerTotals(), DB.profiles()]);
    Accounts.remember(totals);
    adminPending = pending;
    adminStale = approved.filter(s => !s.points_locked).map(s => ({ s, np: recomputePoints(s) })).filter(x => x.np !== null && x.np !== Number(x.s.points));
    $("#admin-adjust").innerHTML = adminStale.length ? `<div class="adjust-banner"><div><b>${adminStale.length}</b> complétion(s) ne valent plus le bon nombre de points d'après les classements actuels (Pointercrate, AREDL, barème). Les points fixés à la main (🔒) ne sont jamais touchés.</div>
      <details><summary>Voir le détail</summary><ul>${adminStale.slice(0, 60).map(x => `<li>${esc(x.s.profiles?.gd_name ?? x.s.player_name)} · ${esc(x.s.level_name)} : ${fmt(x.s.points)} → <b>${fmt(x.np)}</b></li>`).join("")}</ul></details>
      <button type="button" class="approve-btn" data-act="apply-adjust">Mettre à jour les points</button></div>` : "";
    $("#pending-badge").textContent = pending.length;
    const list = (rows, st, empty) => rows.map(s => subCardHTML(s, st)).join("") || `<div class="empty-state">${empty}</div>`;
    $("#admin-tab-pending").innerHTML  = list(pending, "pending", "Aucune demande en attente.");
    $("#admin-tab-approved").innerHTML = list(approved, "approved", "Aucune complétion approuvée.");
    $("#admin-tab-rejected").innerHTML = list(rejected, "rejected", "Aucune demande refusée.");

    $("#admin-tab-players").innerHTML = totals.map((p, i) => `<div class="player-mgr-card" data-user="${p.id}" data-total="${p.total_points}">
        <div class="pmgr-rank">#${i + 1}</div>
        <div class="pmgr-info"><div class="pmgr-name">${esc(p.gd_name)}</div><div class="pmgr-completions">${p.completions} complétion(s) · bonus : ${fmt(p.bonus)} pts</div></div>
        <div class="pmgr-pts">${fmt(p.total_points)} pts</div>
        <div class="pmgr-actions">
          <div class="pmgr-adjust-row"><input type="number" class="pmgr-pts-input" placeholder="pts" min="1"><button class="pmgr-add-btn" data-act="pts-add">+ Ajouter</button><button class="pmgr-sub-btn" data-act="pts-sub">− Retirer</button></div>
          <button class="pmgr-delete-btn" data-act="pts-zero">Remettre à zéro</button>
        </div></div>`).join("") || `<div class="empty-state">Aucun joueur.</div>`;

    $("#admin-tab-accounts").innerHTML = `<p class="data-note">Pour supprimer un compte ou voir les emails : Supabase → Authentication → Users.</p>` +
      profiles.map(a => `<div class="player-mgr-card"><div class="pmgr-rank">${Accounts.avatar(a.gd_name, 40)}</div>
        <div class="pmgr-info"><div class="pmgr-name">${esc(a.gd_name)}${a.is_admin ? " · admin" : ""}</div><div class="pmgr-completions">créé le ${frDate(a.created_at)} · ${a.gd_verified ? "pseudo confirmé" : "pseudo non confirmé"}</div></div><div></div><div></div></div>`).join("");
  } catch (e) { $("#admin-tab-pending").innerHTML = errorBox(e); }
}

async function onAdminClick(e) {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act, id = Number(b.dataset.id);
  const card = b.closest(".submission-card, .player-mgr-card");
  b.disabled = true;
  try {
    if (act === "apply-adjust") {
      await Promise.all(adminStale.map(x => DB.updateSubmission(x.s.id, { points: x.np })));
      toast(`${adminStale.length} complétion(s) mise(s) à jour`);
    } else if (act === "approve") {
      const sub = adminPending.find(s => s.id === id), value = Math.max(0, parseInt(card.querySelector(".sub-pts-input").value) || 0);
      const auto = sub ? recomputePoints(sub) : null;
      const lock = auto !== null ? value !== auto : value !== Number(sub?.points);   // valeur choisie à la main ≠ calcul automatique : on la verrouille
      await DB.updateSubmission(id, { status: "approved", points: value, points_locked: lock });
    }
    else if (act === "reject" || act === "revoke") await DB.updateSubmission(id, { status: "rejected" });
    else if (act === "pts-add" || act === "pts-sub") {
      const n = parseInt(card.querySelector(".pmgr-pts-input").value);
      if (!n || n <= 0) { b.disabled = false; return toast("Entre un nombre de points supérieur à 0", "err"); }
      await DB.addBonus(card.dataset.user, act === "pts-add" ? n : -n);
    } else if (act === "pts-zero") {
      const total = Number(card.dataset.total);
      if (!total) { b.disabled = false; return; }
      if (!confirm("Remettre les points de ce joueur à zéro ? (ses complétions restent enregistrées)")) { b.disabled = false; return; }
      await DB.addBonus(card.dataset.user, -total);
    }
  } catch (err) { toast(err.message || "Action impossible", "err"); }
  renderAdmin(); renderHome();
}

function initAdmin() {
  $$(".admin-tab").forEach(tab => tab.addEventListener("click", () => {
    $$(".admin-tab").forEach(t => t.classList.toggle("active", t === tab));
    $$(".admin-tab-content").forEach(c => c.classList.toggle("active", c.id === `admin-tab-${tab.dataset.tab}`));
  }));
  $("#admin-dashboard").addEventListener("click", onAdminClick);
}

// ============================================================
//  8. FOND ANIMÉ
// ============================================================
function initBgCanvas() {
  const canvas = $("#bg-canvas"), ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W, H, P = [];
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; P = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, r: Math.random() * 1.5 + .5, a: Math.random() * .4 + .1 })); };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      if (!still) { p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H; }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fillStyle = `rgba(180,100,255,${p.a})`; ctx.fill();
    }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const d = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y);
      if (d < 100) { ctx.beginPath(); ctx.strokeStyle = `rgba(140,60,255,${.08 * (1 - d / 100)})`; ctx.lineWidth = .5; ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke(); }
    }
    if (!still) requestAnimationFrame(draw);
  };
  resize(); draw();
  addEventListener("resize", () => { resize(); if (still) draw(); });
}

// ============================================================
//  9. DÉMARRAGE
// ============================================================
document.addEventListener("DOMContentLoaded", async () => {
  initBgCanvas();
  initList(); initSubmit(); initAccount(); initAdmin(); initModal();
  $("#cloud-banner").style.display = Cloud.ready ? "none" : "";
  $("#about-points").innerHTML = pointsTableHTML();
  $("#home-points").innerHTML  = pointsTableHTML();
  renderPCSource(); renderAredlSource();
  document.addEventListener("dl:aredl", () => { renderAredlSource(); if ($(".section.active")?.id === "section-admin") renderAdmin(); });
  document.addEventListener("dl:pc", () => { renderPCSource(); if (listState.mode === "pc") runList(true); });
  document.addEventListener("dl:session", () => {                 // connexion / déconnexion / changement de profil
    updateNavAccount();
    const active = $(".section.active")?.id.replace("section-", "");
    if (["home", "submit", "leaderboard", "account", "admin"].includes(active)) showSection(active, false);
  });
  updateNavAccount();
  initRouter();
  refreshPointercrate();                                          // met à jour le top 150 en arrière-plan
  refreshAredl();                                                 // idem pour le classement AREDL
  await Accounts.init();                                          // récupère la session (et déclenche dl:session)
  if (Accounts.isRecovering()) showSection("account");            // arrivée depuis l'email « mot de passe oublié »
});
