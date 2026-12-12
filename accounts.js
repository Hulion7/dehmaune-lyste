// ============================================================
//  DEHMAUNE LYSTE — accounts.js
//  Comptes = Supabase Auth (email + mot de passe) + une ligne « profil » (pseudo GD, icône).
//  Supabase s'occupe du chiffrement des mots de passe, des emails de confirmation
//  et de « mot de passe oublié ». Ici on ne fait que l'appeler.
// ============================================================
const Accounts = (() => {
  const FORMS = ICON_FORMS.map(f => f.id);
  const NOT_READY = "La base de données n'est pas configurée (voir config.js).";
  const cache = new Map();                                        // pseudo -> { form, icons }  (pour dessiner les avatars)
  let session = null, profile = null, recovering = false;

  const ok   = (extra = {}) => ({ ok: true, ...extra });
  const fail = error => ({ ok: false, error });
  const emit = () => document.dispatchEvent(new CustomEvent ("dl:session"));
  const redirect = () => location.protocol.startsWith("http") ? location.origin + location.pathname : undefined;

  function remember(rows) {
    for (const r of rows || []) if (r?.gd_name) cache.set(norm(r.gd_name), { form: r.form, icons: r.icons });
  }

  // Messages d'erreur de Supabase -> français
  function translate(err) {
    const m = String(err?.message || err || "");
    if (/already (been )?registered|already exists/i.test(m)) return "Cet email est déjà utilisé.";
    if (/invalid login/i.test(m))                               return "Email ou mot de passe incorrect.";
    if (/not confirmed/i.test(m))                               return "Confirme d'abord ton email (regarde ta boîte mail).";
    if (/rate limit|too many/i.test(m))                         return "Trop de demandes. Réessaie dans quelques minutes.";
    if (/password/i.test(m) && /(least|short|weak)/i.test(m))   return "Mot de passe trop court ou trop faible.";
    if (/Failed to fetch|NetworkError/i.test(m))                return "Impossible de joindre la base de données.";
    return m || "Erreur inconnue.";
  }

  async function loadProfile() {
    if (!session) { profile = null; return; }
    const { data } = await Cloud.client.from("profiles").select("*").eq("id", session.user.id).maybeSingle();
    profile = data ?? null;
    remember([profile]);
  }

  // À appeler une fois au démarrage
  async function init() {
    if (!Cloud.ready) return;
    const { data } = await Cloud.client.auth.getSession();
    session = data.session;
    await loadProfile();
    Cloud.client.auth.onAuthStateChange((event, s) => {
      session = s;
      if (event === "PASSWORD_RECOVERY") recovering = true;       // l'utilisateur arrive depuis l'email « mot de passe oublié »
      setTimeout(async () => { await loadProfile(); emit(); }, 0); // différé : appeler Supabase directement ici peut bloquer
    });
    emit();
  }

  async function register({ gdName, email, password, form, gdIcons, gdVerified }) {
    if (!Cloud.ready) return fail(NOT_READY);
    gdName = String(gdName || "").trim();
    email  = String(email  || "").trim().toLowerCase();
    if (!/^[A-Za-z0-9_ \-]{3,20}$/.test(gdName)) return fail("Pseudo GD invalide (3 à 20 caractères : lettres, chiffres, _ - espace).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Adresse email invalide.");
    if (String(password || "").length < 8) return fail("Le mot de passe doit faire au moins 8 caractères.");

    const taken = await Cloud.client.from("profiles").select("id").ilike("gd_name", gdName.replace(/[\\%_]/g, c => "\\" + c)).maybeSingle();
    if (taken.data) return fail("Un compte existe déjà pour ce pseudo GD.");

    const { data, error } = await Cloud.client.auth.signUp({
      email, password,
      options: { emailRedirectTo: redirect(), data: { gd_name: gdName, form: FORMS.includes(form) ? form : "icon", icons: gdIcons || null, gd_verified: !!gdVerified } },
    });
    if (error) return fail(translate(error));
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return fail("Cet email est déjà utilisé.");
    return ok({ needsConfirm: !data.session });                   // true si l'email doit être confirmé avant de se connecter
  }

  async function login(email, password) {
    if (!Cloud.ready) return fail(NOT_READY);
    const { error } = await Cloud.client.auth.signInWithPassword({ email: String(email || "").trim().toLowerCase(), password });
    return error ? fail(translate(error)) : ok();
  }
  const logout = async () => { if (Cloud.ready) await Cloud.client.auth.signOut(); };

  async function requestReset(email) {
    if (!Cloud.ready) return fail(NOT_READY);
    const { error } = await Cloud.client.auth.resetPasswordForEmail(String(email || "").trim().toLowerCase(), { redirectTo: redirect() });
    return error ? fail(translate(error)) : ok();
  }
  async function setNewPassword(pw) {                             // après le lien reçu par email
    if (String(pw || "").length < 8) return fail("Le mot de passe doit faire au moins 8 caractères.");
    const { error } = await Cloud.client.auth.updateUser({ password: pw });
    if (error) return fail(translate(error));
    recovering = false; emit();
    return ok();
  }
  async function changePassword(oldPw, newPw) {
    if (!session) return fail("Tu n'es pas connecté.");
    if (String(newPw || "").length < 8) return fail("Le nouveau mot de passe doit faire au moins 8 caractères.");
    const check = await Cloud.client.auth.signInWithPassword({ email: session.user.email, password: oldPw });
    if (check.error) return fail("Ancien mot de passe incorrect.");
    const { error } = await Cloud.client.auth.updateUser({ password: newPw });
    return error ? fail(translate(error)) : ok();
  }

  async function updateProfile(patch) {
    if (!profile) return fail("Tu n'es pas connecté.");
    const { data, error } = await Cloud.client.from("profiles").update(patch).eq("id", profile.id).select("id");
    if (error) return fail(translate(error));
    if (!data?.length) return fail("Modification refusée.");
    await loadProfile(); emit();
    return ok();
  }
  const setForm  = form  => FORMS.includes(form) ? updateProfile({ form }) : Promise.resolve(fail("Icône invalide."));
  // Forme + « look » (mode, couleurs 1 et 2, glow du joueur, glow du cadre) ; look = null pour tout remettre par défaut
  async function saveAppearance({ form, look }) {
    if (!profile) return fail("Tu n'es pas connecté.");
    if (!FORMS.includes(form)) return fail("Icône invalide.");
    const icons = { ...(profile.icons || {}) };
    delete icons.custom;                                            // ancien format
    const clean = cleanLook(look);
    if (clean) icons.look = clean; else delete icons.look;
    return updateProfile({ form, icons });
  }

  const setIcons = icons => updateProfile({ icons });

  // Dessin d'un avatar pour n'importe quel joueur (icône choisie + skins + couleurs, si on les connaît)
  const avatar = (name, size = 48, form) => {
    const c = cache.get(norm(name));
    return avatarHTML(name, form ?? c?.form ?? "icon", size, c?.icons ?? null);
  };

  return {
    init, register, login, logout, requestReset, setNewPassword, changePassword, setForm, setIcons, saveAppearance, remember, avatar,
    current: () => profile, email: () => session?.user?.email ?? null, isAdmin: () => !!profile?.is_admin,
    isRecovering: () => recovering, clearRecovery: () => { recovering = false; },
  };
})();
