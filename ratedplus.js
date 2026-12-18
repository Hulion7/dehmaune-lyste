// ============================================================
//  DEHMAUNE LYSTE — ratedplus.js
//  Copie du top 150 de https://pointercrate.com/ratedplus/
//  Relevé le 6 décembre 2026.  Format : [rang, "nom du niveau", "publisher"]
//
//  Pour mettre à jour : remplace simplement les lignes ci-dessous
//  (le site ne lit que ce tableau, il n'appelle pas Pointercrate).
// ============================================================
// Quand l'auteur d'un niveau dans le jeu s'écrit autrement que le « publisher » Pointercrate,
// ajoute une ligne ici pour que le niveau soit bien reconnu :  "nom du niveau en minuscules": ["auteur dans le jeu"]
const PC_AUTHOR_ALIASES = {
  // "thinking space ii": ["drcuber"],
};

const PC_SNAPSHOT_DATE = "6 décembre 2026";
const PC_TOP_LIMIT = 150;

const RATEDPLUS_TOP150 = [
  [1, "GRIEF", "icedcave"], [2, "Artemis 13", "Mvngo"], [3, "Society", "Neomarbilan"], [4, "Thinking Space II", "CairoX"],
  [5, "Amethyst", "iMist"], [6, "Flamewall", "Narwall"], [7, "Tidal Wave", "OniLink"], [8, "Green Bullet", "cherryteam"],
  [9, "ORBIT", "MindCap"], [10, "Antarctic Lights", "declanlc"], [11, "Nullscapes", "Kiba"], [12, "Quanteuse processing", "Renn241"],
  [13, "BOOBAWAMBA", "Akunakunn"], [14, "The Bloop", "[TARIQ] murkkat"], [15, "Every End", "MindCap"], [16, "Ashley Wave Trials", "oddmod"],
  [17, "Old Orochi", "Platnuu"], [18, "KILLSTEALER", "rynoxious"], [19, "Subsuming Vortex", "[TCD] Cursed"], [20, "Silent clubstep", "TheRealSailent"],
  [21, "Penumbral", "cherryteam"], [22, "Ultra Paracosm", "declanlc"], [23, "andromeda", "Insxne97"], [24, "Anathema", "nikroplays"],
  [25, "Azure Flare", "ItsHybrid"], [26, "Defeated Circles", "GXQ"], [27, "Avernus", "PockeWindfish"], [28, "FOREST OF SPIKES", "bims"],
  [29, "Acheron", "ryamu"], [30, "METROPOLIS", "KZLR"], [31, "Spectre", "xander"], [32, "Menace", "Arraegen"],
  [33, "Abyss of Darkness", "Exen"], [34, "Tunnel of Despair", "Exen"], [35, "Kyouki", "｛出見塩｝"], [36, "Sacrifice", "Laniakea"],
  [37, "Based After Based", "Akunakunn"], [38, "cognitohazard", "MercuryDT"], [39, "The Lightning Rod", "Lavatrex"], [40, "Maniacal Chains", "LordDivinity"],
  [41, "Thinking Space II", "CoCyMain"], [42, "Slaughterhouse", "icedcave"], [43, "Subterminal Point", "SyQual"], [44, "KOCMOC", "cherryteam"],
  [45, "BEING HOME", "[FC] Turtl123"], [46, "Deimos", "ItsHybrid"], [47, "zorin", "태리"], [48, "Prismline", "ItsHarryy"],
  [49, "CHIL", "McCoco"], [50, "BASSLINE JUNKIE", "MCBIGMACPLAYZ"], [51, "Sakupen Circles", "[TCD] Diamond"], [52, "AMY", "ViZeris"],
  [53, "The Salt Factory", "[UFA] Nickname09"], [54, "Master of Puppets", "TheZinkYT"], [55, "Lost in Time 2", "Zeronium"], [56, "Silentlocked", "GDSkele"],
  [57, "Eyes in the Water", "hawkyre"], [58, "CONVULSION", "stellar"], [59, "Bellatrix", "Dan2D"], [60, "Snowbound", "[JUICE] Amplitron"],
  [61, "Shadow Of The Past", "ViZeris"], [62, "ace", "TheBigCheese69"], [63, "Firework", "[TCD] Trick"], [64, "Through The Gates", "TeamTheDashers"],
  [65, "Apocalyptic Trilogy", "APTeamOfficial"], [66, "Pinnacle of Life", "skzyl"], [67, "NervHell", "ASVTeam"], [68, "KOSETSU", "fwe"],
  [69, "BLAZEIT", "RollTheDice"], [70, "Voltage", "ThePurgatory"], [71, "NOMAD", "ReeseVT"], [72, "Loops of Fury", "[TCC] Enfur"],
  [73, "Fracture", "Arrow"], [74, "poocubed", "Liisp"], [75, "Hazard Duty Pay", "UNBIPENTIUM"], [76, "Calibrate", "[SARK] Bamvie"],
  [77, "MINUSdry", "CDMusic"], [78, "Deadlier Clubstep", "HeroZombie80"], [79, "The Hallucination", "SyQual"], [80, "Blooming Blossoms", "nikoberry"],
  [81, "COMBUSTION", "[SKWAD] Cersia"], [82, "Saul Goodman", "Renn241"], [83, "garden", "[SKG] Madison Yuko"], [84, "BRITNEY NO SCLEARS", "wabas"],
  [85, "Stellar Night", "icedcave"], [86, "Gaggatrondra", "JCMoon"], [87, "Sevvend Clubstep", "cherryteam"], [88, "Edge of Destiny", "CDMusic"],
  [89, "Losing Your Mind", "GDgalaxygaming"], [90, "ETERNALtheory", "[AUF] Hyperlith"], [91, "Haunted Ship", "awesomeme360"], [92, "The Plunge", "Dolabill"],
  [93, "Solar Flare", "Linear"], [94, "The Catacombs", "[SKWAD] Cersia"], [95, "LIMBO", "MindCap"], [96, "Codependence", "TCTeam"],
  [97, "Collapse", "[TSC] Nexel"], [98, "Belladonna", "cherryteam"], [99, "Mayhem", "[DL] LordVadercraft"], [100, "CHROMACAVE", "HappyMoby"],
  [101, "Wavterminal", "Skyavoxii"], [102, "walter white", "Renn241"], [103, "Infinite Chaos", "CairoX"], [104, "Make Paul Dance", "Bemq"],
  [105, "Operation Evolution", "Halzion"], [106, "Damascus", "Dzeser"], [107, "Decks Dark", "[SKG] Madison Yuko"], [108, "SARYYX NEVER CLEAR", "artos"],
  [109, "The Yangire", "Dorami"], [110, "Climax", "HushLC"], [111, "ORDINARY", "vit12"], [112, "Marks", "[j] HazelSZL"],
  [113, "Sinister Silence", "Wahffle"], [114, "THE JET ENGINE", "[TARIQ] Billzer"], [115, "Coalescence", "[JUICE] Amplitron"], [116, "Midnight", "[SKG] Madison Yuko"],
  [117, "Doppler", "At424"], [118, "Cimmerian Shade", "spcreat"], [119, "PSYCHOPATH", "DeniPol"], [120, "TrakineS", "Laranjoo"],
  [121, "Between Duality", "[TSC] Nexel"], [122, "arcturus", "Maxfs"], [123, "l o v e", "fletchrr"], [124, "Diabolic ClubStep", "Sevant"],
  [125, "BEELINE", "[DOOBY] Galaxxyss"], [126, "DreamStep", "[LARP] Blaster1337"], [127, "Sonic Wave Infinity", "APTeamOfficial"], [128, "Abocto", "luaragmd"],
  [129, "Tartarus", "-"], [130, "Waterfall", "cherryteam"], [131, "Jigsaw", "NekonGames"], [132, "Delta", "[FaZe] Drakosa"],
  [133, "Trickshot", "[PSL] vonic"], [134, "BPATA MPAKA", "Inex"], [135, "blight", "xSlendy"], [136, "Natural Disaster", "[LASER] Laysah"],
  [137, "The Wonder of You", "HangerLord"], [138, "Dualist", "SyncTM"], [139, "Sanctity", "[JUICE] Amplitron"], [140, "The Golden", "BoBoBoBoBoBoBo"],
  [141, "frame reframe", "adumme"], [142, "Oblivion", "[DLNW] Dice88"], [143, "Viprin UFO", "hawkyre"], [144, "NETWORK", "Agat3"],
  [145, "ATOMIC CANNON Mk III", "Lieb"], [146, "Terminal Rampancy", "Xyriak"], [147, "Verdant Landscape", "Nisha"], [148, "Levigo", "Swib"],
  [149, "Checked Steam", "gruzy"], [150, "Heavenly Sakupen", "Youknowwho"],
];
