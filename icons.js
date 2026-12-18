// ============================================================
//  DEHMAUNE LYSTE — icons.js
//  Icônes de joueur dessinées par le site (SVG) : 2 couleurs + glow.
//  Pas de dépendance à GDBrowser, donc ça marche toujours.
//  Chaque forme est dessinée sur une grille de 64×64.
// ============================================================
const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ""));

const S = (w = 3) => `stroke="#000" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const SVG_FORMS = {
  // Cube
  icon: (a, b) => `<rect x="7" y="7" width="50" height="50" rx="5" fill="${a}" ${S()}/>
    <rect x="17" y="17" width="30" height="30" rx="3" fill="${b}" ${S(2.5)}/>
    <rect x="22" y="24" width="8" height="8" fill="#fff" ${S(2)}/><rect x="34" y="24" width="8" height="8" fill="#fff" ${S(2)}/>
    <rect x="22" y="37" width="20" height="4" fill="#000"/>`,
  // Vaisseau
  ship: (a, b) => `<path d="M10 36 L54 36 L61 44 L53 53 L14 53 L7 44 Z" fill="${a}" ${S()}/>
    <path d="M22 36 C22 18 43 18 43 36 Z" fill="${b}" ${S()}/>
    <path d="M10 36 L2 27 L2 54 L9 50 Z" fill="${b}" ${S(2.5)}/>
    <path d="M27 31 C28 25 34 24 36 27" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
  // Boule
  ball: (a, b) => `<g fill="${a}" ${S(2.5)}>${[0, 45, 90, 135, 180, 225, 270, 315].map(r => `<rect x="28" y="3" width="8" height="12" rx="2" transform="rotate(${r} 32 32)"/>`).join("")}</g>
    <circle cx="32" cy="32" r="21" fill="${a}" ${S()}/><circle cx="32" cy="32" r="12" fill="${b}" ${S(2.5)}/>
    <circle cx="32" cy="32" r="4.5" fill="#fff" ${S(2)}/>`,
  // UFO
  ufo: (a, b) => `<path d="M17 33 C17 11 47 11 47 33 Z" fill="${b}" ${S()}/>
    <path d="M25 24 C27 18 33 16 37 18" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <ellipse cx="32" cy="39" rx="29" ry="11" fill="${a}" ${S()}/>
    <circle cx="14" cy="40" r="3" fill="#fff"/><circle cx="32" cy="44" r="3" fill="#fff"/><circle cx="50" cy="40" r="3" fill="#fff"/>`,
  // Wave
  wave: (a, b) => `<path d="M59 32 L5 9 L20 32 L5 55 Z" fill="${a}" ${S()}/>
    <path d="M45 32 L17 20 L25 32 L17 44 Z" fill="${b}" ${S(2.5)}/>`,
  // Robot
  robot: (a, b) => `<rect x="4" y="33" width="10" height="15" rx="2" fill="${a}" ${S()}/><rect x="50" y="33" width="10" height="15" rx="2" fill="${a}" ${S()}/>
    <rect x="14" y="36" width="36" height="15" rx="3" fill="${b}" ${S()}/>
    <rect x="16" y="51" width="12" height="9" rx="2" fill="${a}" ${S()}/><rect x="36" y="51" width="12" height="9" rx="2" fill="${a}" ${S()}/>
    <rect x="12" y="5" width="40" height="29" rx="5" fill="${a}" ${S()}/>
    <rect x="17" y="13" width="30" height="12" rx="3" fill="${b}" ${S(2.5)}/>
    <circle cx="26" cy="19" r="3.2" fill="#fff"/><circle cx="38" cy="19" r="3.2" fill="#fff"/>`,
  // Araignée
  spider: (a, b) => {
    const leg = d => `<path d="${d}" fill="none" stroke="#000" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${b}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    return leg("M22 27 L8 14 L3 28") + leg("M20 34 L4 40 L9 56") + leg("M42 27 L56 14 L61 28") + leg("M44 34 L60 40 L55 56") +
      `<ellipse cx="32" cy="31" rx="16" ry="14" fill="${a}" ${S()}/>
       <circle cx="25.5" cy="27" r="5" fill="#fff" ${S(2)}/><circle cx="38.5" cy="27" r="5" fill="#fff" ${S(2)}/>
       <circle cx="26.5" cy="28" r="2" fill="#000"/><circle cx="37.5" cy="28" r="2" fill="#000"/>
       <path d="M26 39 L29 47 L32 39 Z M32 39 L35 47 L38 39 Z" fill="${b}" ${S(2)}/>`;
  },
  // Swing (hélice)
  swing: (a, b) => `<rect x="30" y="21" width="4" height="12" fill="#000"/>
    <rect x="5" y="14" width="54" height="7" rx="3.5" fill="${b}" ${S()}/>
    <rect x="15" y="31" width="34" height="27" rx="5" fill="${a}" ${S()}/>
    <rect x="21" y="37" width="22" height="14" rx="3" fill="${b}" ${S(2.5)}/>
    <circle cx="28" cy="44" r="2.8" fill="#fff"/><circle cx="36" cy="44" r="2.8" fill="#fff"/>`,
  // Jetpack
  jetpack: (a, b) => `<path d="M9 36 L1 29 L1 43 Z" fill="#ffd34d" ${S(2)}/>
    <rect x="7" y="28" width="14" height="16" rx="3" fill="${b}" ${S()}/>
    <rect x="18" y="21" width="40" height="30" rx="10" fill="${a}" ${S()}/>
    <circle cx="43" cy="34" r="9" fill="${b}" ${S(2.5)}/>
    <path d="M38 31 C39 28 43 27 45 29" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="22" y="44" width="18" height="3" rx="1.5" fill="#000" opacity=".35"/>`,
};

// Dessin complet : svgIcon("ship", "#ff8800", "#00aaff", size)
const svgIcon = (form, c1, c2, size = 48, style = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" style="${style}" aria-hidden="true">${(SVG_FORMS[form] ?? SVG_FORMS.icon)(c1, c2)}</svg>`;

// ── « Look » d'un joueur : { mode, c1, c2, pg (glow du joueur), fg (glow du cadre) } ──
//  mode "gd"     : skin réel dessiné par GDBrowser (+ glows éventuels)
//  mode "gdtint" : skin réel recolorié avec les couleurs 1 et 2
//  mode "svg"    : icône dessinée par le site avec les couleurs 1 et 2
function cleanLook(l) {
  if (!l || typeof l !== "object") return null;
  const hex = (v, d) => (isHex(v) ? v.toLowerCase() : d);
  const out = { mode: ["svg", "gdtint"].includes(l.mode) ? l.mode : "gd", c1: hex(l.c1, "#7dff00"), c2: hex(l.c2, "#00d5ff"), pg: hex(l.pg, null), fg: hex(l.fg, null) };
  return out.mode === "gd" && !out.pg && !out.fg ? null : out;      // rien à personnaliser
}
function lookOf(icons) {
  const l = cleanLook(icons?.look);
  if (l) return l;
  const c = icons?.custom;                                           // ancien format (une seule teinte)
  return c && isHex(c.c1) && isHex(c.c2) ? { mode: "svg", c1: c.c1.toLowerCase(), c2: c.c2.toLowerCase(), pg: null, fg: c.c2.toLowerCase() } : null;
}
