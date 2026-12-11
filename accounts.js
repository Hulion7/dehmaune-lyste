<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dehmaune Lyste — Demon List</title>
  <meta name="description" content="Demon list Geometry Dash : soumets tes complétions, gagne des points, grimpe au classement." />
  <link rel="stylesheet" href="style.css" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Mono:wght@400;700&family=Rajdhani:wght@400;500;600;700&display=swap" rel="stylesheet" />
</head>
<body>
  <canvas id="bg-canvas"></canvas>

  <!-- ===================== EN-TÊTE ===================== -->
  <header class="site-header">
    <div class="header-inner">
      <!-- Cliquer sur le logo ramène à l'accueil -->
      <a href="#home" class="logo" data-goto="home" title="Retour à l'accueil">
        <span class="logo-dt">DL</span>
        <span class="logo-text">
          <span class="logo-title">Dehmaune Lyste</span>
          <span class="logo-sub">Demon List</span>
        </span>
      </a>
      <nav class="main-nav">
        <a href="#list"        class="nav-link" data-goto="list"        data-section="list">Liste</a>
        <a href="#submit"      class="nav-link" data-goto="submit"      data-section="submit">Soumettre</a>
        <a href="#leaderboard" class="nav-link" data-goto="leaderboard" data-section="leaderboard">Classement</a>
        <a href="#account"     class="nav-link" data-goto="account"     data-section="account" id="nav-account">Compte</a>
        <a href="#about"       class="nav-link" data-goto="about"       data-section="about">À propos</a>
        <a href="#admin"       class="nav-link nav-admin-link" id="nav-admin" style="display:none" data-goto="admin" data-section="admin">⚙ Admin</a>
      </nav>
      <div class="header-accent"></div>
    </div>
  </header>

  <div class="cloud-banner" id="cloud-banner" style="display:none">
    La base de données n'est pas encore configurée : les comptes, soumissions et classements sont désactivés.
    Ouvre <b>config.js</b> et suis <b>EXPLICATIONS.md</b>.
  </div>

  <main class="main-content">

    <!-- ===================== ACCUEIL ===================== -->
    <section id="section-home" class="section active">
      <div class="hero">
        <h1 class="hero-title">Dehmaune Lyste</h1>
        <p class="hero-sub">La demon list où chaque niveau terminé rapporte des points. Crée ton compte avec ton pseudo Geometry Dash, soumets tes complétions et monte au classement.</p>
        <div class="hero-cta">
          <button class="submit-btn hero-btn" data-goto="submit"><span class="btn-text">Soumettre une complétion</span></button>
          <button class="ghost-btn" data-goto="list">Explorer les niveaux</button>
          <button class="ghost-btn" data-goto="account" id="home-account-btn">Créer un compte</button>
        </div>
        <div class="claude-badge">🤖 Site conçu et codé par <b>Claude</b>, l'assistant IA d'Anthropic</div>
      </div>

      <div class="home-stats" id="home-stats"></div>

      <h2 class="home-h2">Le podium</h2>
      <div class="podium" id="home-podium"></div>

      <h2 class="home-h2">Comment ça marche</h2>
      <div class="steps-grid">
        <div class="about-card"><h3>1. Crée ton compte</h3><p>Avec ton pseudo Geometry Dash, un email et un mot de passe. Tu choisis l'icône qui s'affichera au classement.</p></div>
        <div class="about-card"><h3>2. Soumets un niveau</h3><p>Cherche le niveau, ajoute une vidéo si tu en as une. Les points sont calculés automatiquement.</p></div>
        <div class="about-card"><h3>3. Un admin valide</h3><p>Dès que la complétion est approuvée, les points arrivent sur ton compte et tu montes au classement.</p></div>
      </div>

      <h2 class="home-h2">Barème des points</h2>
      <div class="about-card" id="home-points"></div>
    </section>

    <!-- ===================== LISTE ===================== -->
    <section id="section-list" class="section">
      <div class="section-header">
        <h1 class="section-title">Liste des niveaux</h1>
        <p class="section-desc">Cherche n'importe quel niveau Geometry Dash : la difficulté s'affiche toute seule, et les points pour les demons.</p>
      </div>

      <div class="gdb-search-bar">
        <div class="gdb-search-box">
          <span class="search-icon">⌕</span>
          <input type="text" id="list-search-input" placeholder="Nom d'un niveau…" autocomplete="off" />
          <div class="level-search-spinner" id="list-spinner"></div>
        </div>
        <div class="filter-group" id="list-filters">
          <button class="filter-btn active" data-mode="gdb">Tous</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2">Demons</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2" data-demon="5">Extreme</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2" data-demon="4">Insane</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2" data-demon="3">Hard</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2" data-demon="2">Medium</button>
          <button class="filter-btn" data-mode="gdb" data-diff="-2" data-demon="1">Easy</button>
          <button class="filter-btn" data-mode="pc">Top 150 Pointercrate</button>
        </div>
      </div>

      <div class="pc-source" id="pc-source"></div>
      <div class="pc-source" id="aredl-source"></div>
      <div class="list-search-hint" id="list-hint">Tape le nom d'un niveau (une lettre suffit) pour lancer la recherche, ou ouvre le top 150 Pointercrate.</div>
      <div class="list-container" id="demon-list-container"></div>
      <div class="list-load-more" id="list-load-more" style="display:none"><button id="load-more-btn">Voir plus</button></div>
    </section>

    <!-- ===================== SOUMETTRE ===================== -->
    <section id="section-submit" class="section">
      <div class="section-header">
        <h1 class="section-title">Soumettre une complétion</h1>
        <p class="section-desc">Seuls les niveaux Demon peuvent être soumis. Un admin vérifie chaque demande avant de créditer les points.</p>
      </div>

      <div class="gate-card" id="submit-gate">
        <h3>Connecte-toi pour soumettre</h3>
        <p>Tes points sont enregistrés sur ton compte. Crée-en un en une minute avec ton pseudo Geometry Dash.</p>
        <button class="submit-btn" data-goto="account"><span class="btn-text">Connexion / Création de compte</span></button>
      </div>

      <div class="submit-layout" id="submit-form-wrap" style="display:none">
        <div class="submit-form-card">
          <div class="submit-as" id="submit-as"></div>

          <div class="form-group">
            <label for="level-search-input">Niveau complété</label>
            <div class="level-search-wrapper">
              <input type="text" id="level-search-input" placeholder="Nom d'un demon (une lettre suffit)…" autocomplete="off" />
              <div class="level-search-spinner" id="level-search-spinner"></div>
              <div class="level-search-results" id="level-search-results"></div>
            </div>
            <div class="selected-level-card" id="selected-level-card" style="display:none">
              <div class="slc-left">
                <span id="slc-face"></span>
                <div>
                  <div class="slc-name" id="slc-name"></div>
                  <div class="slc-creator" id="slc-creator"></div>
                </div>
              </div>
              <div class="slc-pts" id="slc-pts"></div>
              <button class="slc-clear" id="slc-clear" title="Changer de niveau">✕</button>
            </div>
          </div>

          <div class="form-group">
            <label>Preuve vidéo <span class="label-opt">(optionnel)</span></label>
            <div class="video-input-toggle">
              <button class="vit-btn active" id="vit-url-btn" type="button">Lien</button>
              <button class="vit-btn" id="vit-file-btn" type="button">Fichier</button>
            </div>
            <input type="url" id="video-url" placeholder="https://youtube.com/…" />
            <div id="video-file-wrap" style="display:none">
              <div class="file-row">
                <label class="ghost-btn file-btn"><input type="file" id="video-file" accept="video/*" hidden>Choisir un fichier</label>
                <span id="video-file-name" class="file-chosen">Aucun fichier choisi</span>
              </div>
              <div class="file-hint">Sans serveur de stockage, seul le nom du fichier est enregistré. Un lien YouTube est plus fiable.</div>
            </div>
          </div>

          <div class="form-group">
            <label for="attempts">Nombre d'essais <span class="label-opt">(optionnel)</span></label>
            <input type="number" id="attempts" min="1" placeholder="ex : 4200" />
          </div>

          <div class="form-group">
            <label for="submit-message">Message <span class="label-opt">(optionnel)</span></label>
            <textarea id="submit-message" placeholder="Informations pour l'admin…"></textarea>
          </div>

          <button class="submit-btn" id="submit-completion"><span class="btn-text">Envoyer la demande</span></button>
          <div class="submit-feedback" id="submit-feedback"></div>
        </div>

        <div class="points-preview-card">
          <div class="preview-header">Points de ce niveau</div>
          <div class="preview-level-name" id="preview-name">Choisis un niveau</div>
          <div class="preview-difficulty" id="preview-diff">—</div>
          <div class="preview-pts-display">
            <span class="preview-pts-num" id="preview-pts">0</span>
            <span class="preview-pts-label">points</span>
          </div>
          <div class="preview-formula">
            <div class="formula-row"><span>Source</span><span id="formula-source">—</span></div>
            <div class="formula-row"><span>Difficulté</span><span id="formula-diff-label">—</span></div>
            <div class="formula-row total"><span>Total</span><span id="formula-total">—</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- ===================== CLASSEMENT ===================== -->
    <section id="section-leaderboard" class="section">
      <div class="section-header">
        <h1 class="section-title">Classement</h1>
        <p class="section-desc">Les joueurs sont classés selon leur total de points.</p>
      </div>
      <div class="leaderboard-container" id="leaderboard-container"></div>
    </section>

    <!-- ===================== COMPTE ===================== -->
    <section id="section-account" class="section">
      <div class="section-header">
        <h1 class="section-title">Mon compte</h1>
      </div>

      <div class="cloud-banner" id="cloud-off" style="display:none">La base de données n'est pas configurée : impossible de créer un compte ou de se connecter pour l'instant.</div>

      <!-- Arrivée depuis l'email « mot de passe oublié » -->
      <div class="auth-card" id="recovery-card" style="display:none">
        <h3 class="auth-title">Choisis un nouveau mot de passe</h3>
        <form id="recovery-form" autocomplete="off">
          <div class="form-group"><label for="rec-pw">Nouveau mot de passe</label><input type="password" id="rec-pw" autocomplete="new-password" required /></div>
          <div class="form-group"><label for="rec-pw2">Confirmer</label><input type="password" id="rec-pw2" autocomplete="new-password" required /></div>
          <button class="submit-btn" type="submit"><span class="btn-text">Enregistrer</span></button>
          <div class="submit-feedback" id="recovery-feedback"></div>
        </form>
      </div>

      <!-- Visiteur : connexion / création -->
      <div id="account-guest">
        <div class="auth-card">
          <div class="auth-tabs">
            <button class="auth-tab active" data-auth="login">Connexion</button>
            <button class="auth-tab" data-auth="register">Créer un compte</button>
          </div>

          <form id="login-form" class="auth-panel active" autocomplete="on">
            <div class="form-group"><label for="login-id">Email</label><input type="email" id="login-id" autocomplete="username" required /></div>
            <div class="form-group"><label for="login-pw">Mot de passe</label><input type="password" id="login-pw" autocomplete="current-password" required /></div>
            <button class="submit-btn" type="submit"><span class="btn-text">Se connecter</span></button>
            <button class="link-btn" type="button" id="forgot-link">Mot de passe oublié ?</button>
            <div class="submit-feedback" id="login-feedback"></div>
          </form>

          <form id="forgot-form" class="auth-panel" autocomplete="on">
            <p class="data-note">Entre l'email de ton compte : tu recevras un lien pour choisir un nouveau mot de passe.</p>
            <div class="form-group"><label for="forgot-email">Email</label><input type="email" id="forgot-email" autocomplete="email" required /></div>
            <button class="submit-btn" type="submit"><span class="btn-text">Envoyer le lien</span></button>
            <button class="link-btn" type="button" id="forgot-back">← Retour à la connexion</button>
            <div class="submit-feedback" id="forgot-feedback"></div>
          </form>

          <form id="register-form" class="auth-panel" autocomplete="on">
            <div class="form-group">
              <label for="reg-gdname">Pseudo Geometry Dash</label>
              <div class="player-search-row">
                <input type="text" id="reg-gdname" placeholder="Ton pseudo exact dans le jeu" autocomplete="username" required />
                <button class="gdb-lookup-btn" id="reg-check" type="button">Vérifier</button>
              </div>
              <div class="reg-status" id="reg-status"></div>
            </div>
            <div class="form-group"><label for="reg-email">Email</label><input type="email" id="reg-email" autocomplete="email" required /></div>
            <div class="form-group"><label for="reg-pw">Mot de passe <span class="label-opt">(8 caractères minimum)</span></label><input type="password" id="reg-pw" autocomplete="new-password" required /></div>
            <div class="form-group"><label for="reg-pw2">Confirmer le mot de passe</label><input type="password" id="reg-pw2" autocomplete="new-password" required /></div>
            <div class="form-group">
              <label>Icône affichée au classement</label>
              <div class="icon-picker" id="reg-icons"></div>
            </div>
            <button class="submit-btn" type="submit"><span class="btn-text">Créer mon compte</span></button>
            <div class="submit-feedback" id="register-feedback"></div>
          </form>
        </div>
      </div>

      <!-- Connecté : profil + paramètres -->
      <div id="account-user" style="display:none">
        <div class="profile-head" id="profile-head"></div>
        <div class="settings-grid">
          <div class="settings-card">
            <h3>Mon icône</h3>
            <div class="icon-picker" id="set-icons"></div>
            <div class="color-box" id="set-style-box">
              <div class="style-radios">
                <label class="check-row"><input type="radio" name="icon-style" value="gd" checked> Skin réel de Geometry Dash</label>
                <label class="check-row"><input type="radio" name="icon-style" value="svg"> Icône personnalisée (2 couleurs)</label>
              </div>
              <div class="color-pickers off" id="color-pickers">
                <label>Couleur 1<input type="color" id="set-c1" value="#7dff00"></label>
                <label>Couleur 2<input type="color" id="set-c2" value="#00d5ff"></label>
              </div>
              <div class="glow-rows">
                <div class="glow-row"><label class="check-row"><input type="checkbox" id="set-pg-on"> Glow du joueur</label><input type="color" id="set-pg" value="#00d5ff"></div>
                <div class="glow-row"><label class="check-row"><input type="checkbox" id="set-fg-on"> Glow du cadre</label><input type="color" id="set-fg" value="#8844ff"></div>
              </div>
              <p class="data-note">« Skin réel » garde ton icône Geometry Dash (ses couleurs dépendent de GDBrowser). « Personnalisée » dessine une icône avec tes deux couleurs, sans dépendre de GDBrowser. Les glows marchent dans les deux cas.</p>
            </div>
            <button class="submit-btn small" id="set-icon-save"><span class="btn-text">Enregistrer l'icône</span></button>
              <button class="ghost-btn" id="set-icon-refresh" type="button">Actualiser depuis Geometry Dash</button></div>
            <div class="submit-feedback" id="set-icon-feedback"></div>
          </div>
          <div class="settings-card">
            <h3>Mot de passe</h3>
            <form id="pw-form" autocomplete="off">
              <div class="form-group"><label for="pw-old">Mot de passe actuel</label><input type="password" id="pw-old" autocomplete="current-password" required /></div>
              <div class="form-group"><label for="pw-new">Nouveau mot de passe</label><input type="password" id="pw-new" autocomplete="new-password" required /></div>
              <div class="form-group"><label for="pw-new2">Confirmer</label><input type="password" id="pw-new2" autocomplete="new-password" required /></div>
              <button class="submit-btn small" type="submit"><span class="btn-text">Changer le mot de passe</span></button>
              <div class="submit-feedback" id="pw-feedback"></div>
            </form>
          </div>
          <div class="settings-card wide">
            <h3>Mes complétions</h3>
            <div id="my-completions"></div>
          </div>
        </div>
        <button class="admin-logout-btn" id="logout-btn">Se déconnecter</button>
      </div>
    </section>

    <!-- ===================== À PROPOS ===================== -->
    <section id="section-about" class="section">
      <div class="section-header"><h1 class="section-title">À propos</h1></div>
      <div class="about-grid">
        <div class="about-card"><h3>Des points pour chaque niveau</h3><p>Seuls les niveaux Demon peuvent être soumis. Plus le demon est dur, plus il rapporte.</p></div>
        <div class="about-card"><h3>Le top 150 Pointercrate</h3><p>Les Extreme Demons du top 150 de la liste Rated+ de Pointercrate rapportent plus que les autres, selon leur rang. Les autres Extreme Demons valent 1000 pts, ou 750 pts au-delà de la 1000e place de l'AREDL. Liste <span id="about-pc-date"></span>.</p></div>
        <div class="about-card"><h3>Validation par un admin</h3><p>Chaque complétion est vérifiée avant d'être créditée sur ton compte.</p></div>
        <div class="about-card"><h3>Barème complet</h3><div id="about-points"></div></div>
        <div class="about-card claude-card"><h3>Qui a fait ce site ?</h3><p>Le site entier (design, code, système de comptes) a été conçu et codé par <b>Claude</b>, l'assistant IA d'Anthropic.</p></div>
      </div>
    </section>

    <!-- ===================== ADMIN ===================== -->
    <section id="section-admin" class="section">
      <div id="admin-login-wall">
        <div class="admin-login-card">
          <div class="admin-login-icon">⚙</div>
          <h2 class="admin-login-title">Accès administrateur</h2>
          <p class="admin-login-desc" id="admin-wall-msg"></p>
          <button class="submit-btn" data-goto="account"><span class="btn-text">Aller à mon compte</span></button>
        </div>
      </div>

      <div id="admin-dashboard" style="display:none">
        <div class="section-header">
          <h1 class="section-title">Panel admin</h1>
          <div class="admin-header-row">
            <p class="section-desc">Gère les soumissions, les points et consulte les comptes.</p>
          </div>
        </div>
        <div class="admin-tabs">
          <button class="admin-tab active" data-tab="pending">En attente <span class="tab-badge" id="pending-badge">0</span></button>
          <button class="admin-tab" data-tab="approved">Approuvées</button>
          <button class="admin-tab" data-tab="rejected">Refusées</button>
          <button class="admin-tab" data-tab="players">Joueurs</button>
          <button class="admin-tab" data-tab="accounts">Comptes</button>
        </div>
        <div id="admin-tab-pending"  class="admin-tab-content active"></div>
        <div id="admin-tab-approved" class="admin-tab-content"></div>
        <div id="admin-tab-rejected" class="admin-tab-content"></div>
        <div id="admin-tab-players"  class="admin-tab-content"></div>
        <div id="admin-tab-accounts" class="admin-tab-content"></div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    Site conçu et codé par <b>Claude</b>, l'assistant IA d'Anthropic · Dehmaune Lyste © 2026
  </footer>

  <!-- Fenêtre de détail d'un niveau -->
  <div class="modal-overlay" id="modal-overlay">
    <div class="modal">
      <button class="modal-close" id="modal-close">✕</button>
      <div class="modal-diff-badge" id="modal-diff-badge"></div>
      <h2 class="modal-level-name" id="modal-level-name"></h2>
      <div class="modal-meta">
        <div class="modal-meta-item"><span class="meta-label">Créateur</span><span class="meta-value" id="modal-creator"></span></div>
        <div class="modal-meta-item"><span class="meta-label">Rang Pointercrate</span><span class="meta-value" id="modal-position"></span></div>
        <div class="modal-meta-item"><span class="meta-label">Points</span><span class="meta-value highlight" id="modal-points"></span></div>
        <div class="modal-meta-item"><span class="meta-label">Complétions</span><span class="meta-value" id="modal-completions"></span></div>
      </div>
      <div class="modal-completers">
        <h3>Joueurs ayant terminé ce niveau</h3>
        <div id="modal-completers-list"></div>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="pm-overlay">
    <div class="modal">
      <button class="modal-close" id="pm-close">✕</button>
      <div class="profile-head pm-head" id="pm-head"></div>
      <div class="modal-completers"><h3>Complétions validées</h3><div id="pm-list"></div></div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>

  <!-- Ordre important : chaque fichier utilise ceux qui sont au-dessus -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.8/dist/umd/supabase.js"></script>
  <script src="config.js"></script>
  <script src="data.js"></script>
  <script src="icons.js"></script>
  <script src="ratedplus.js"></script>
  <script src="api.js"></script>
  <script src="db.js"></script>
  <script src="accounts.js"></script>
  <script src="app.js"></script>
</body>
</html>
