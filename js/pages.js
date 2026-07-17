/* ==========================================================================
   PRONOSTIX — Pages
   ========================================================================== */

const Pages = (function () {
  const { fmtOx, fmtDate, crestColor, crestInitials } = UI;

  function matchStatusTag(m) {
    if (m.status === 'live') return `<span class="tag tag-live"><span class="pulse"></span> ${m.minute ? m.minute + "'" : 'EN DIRECT'}</span>`;
    if (m.status === 'finished') return `<span class="tag tag-finished">Terminé</span>`;
    return `<span class="tag tag-upcoming">${fmtDate(m.kickoff)}</span>`;
  }

  function cornerBadge(m) {
    if (m.status === 'live') return `<span class="corner-badge corner-badge--live"><span class="pulse"></span> ${m.minute ? m.minute + "'" : 'LIVE'}</span>`;
    if (m.status === 'finished') return `<span class="corner-badge corner-badge--finished">Terminé</span>`;
    return `<span class="corner-badge corner-badge--upcoming">${fmtDate(m.kickoff)}</span>`;
  }

  function competitionLine(m) {
    return `${m.competition || 'Match'}${m.stage ? ` <span class="dot-sep">•</span> ${m.stage}` : ''}`;
  }

  function crest(name, size) {
    return `<div class="team__crest" style="background:${crestColor(name)};${size ? `width:${size}px;height:${size}px;font-size:${Math.round(size*0.4)}px;` : ''}">${crestInitials(name)}</div>`;
  }
  function crestMini(name) {
    return `<div class="crest-mini" style="background:${crestColor(name)}">${crestInitials(name)}</div>`;
  }

  // Cotes toujours colorées (or/olive), avec une fine barre de probabilité
  // implicite sous chaque option — clin d'œil aux apps de paris grand public.
  function oddsButtons(match, market, big) {
    const implied = market.options.map(o => 1 / Math.max(o.odds, 1.01));
    const total = implied.reduce((a, b) => a + b, 0) || 1;
    return `<div class="odds-row ${big ? 'odds-row--big' : ''}" style="grid-template-columns:repeat(${market.options.length},1fr);">
      ${market.options.map((o, i) => {
        const pct = Math.max(8, Math.round((implied[i] / total) * 100));
        return `
        <div class="odds-btn ${UI.isSelected(market.id, o.key) ? 'selected' : ''}"
             data-bet data-match="${match.id}" data-market="${market.id}" data-option="${o.key}">
          <span class="odds-btn__label">${o.label}</span>
          <span class="odds-btn__val">${o.odds.toFixed(2)}</span>
          <span class="odds-btn__bar"><span style="width:${pct}%"></span></span>
        </div>`;
      }).join('')}
    </div>`;
  }

  function matchCard(m, opts = {}) {
    const mainMarket = m.markets[0];
    const isLiveOrDone = m.status === 'finished' || m.status === 'live';
    return `
    <article class="match-card" data-match-card="${m.id}" data-open-match="${m.id}">
      <div class="match-card__banner" style="--c1:${crestColor(m.home)};--c2:${crestColor(m.away)}">
        <span class="match-card__comp">🏆 ${competitionLine(m)}</span>
        ${cornerBadge(m)}
      </div>
      <div class="match-card__teams">
        <div class="team">
          ${crest(m.home)}
          <div class="team__name">${m.home}</div>
        </div>
        ${isLiveOrDone
          ? `<div class="match-card__score">${m.scoreHome ?? 0} - ${m.scoreAway ?? 0}</div>`
          : `<div class="match-card__vs">VS</div>`}
        <div class="team">
          ${crest(m.away)}
          <div class="team__name">${m.away}</div>
        </div>
      </div>
      ${mainMarket && m.status !== 'finished' ? oddsButtons(m, mainMarket) : m.status === 'finished'
        ? `<div class="muted small center">Marchés clôturés</div>`
        : `<div class="muted small center">Aucune cote disponible pour l'instant</div>`}
      <div class="match-card__foot">
        <span>${m.markets.length} cote${m.markets.length > 1 ? 's' : ''}</span>
        <span class="section__link">Voir tout →</span>
      </div>
    </article>`;
  }

  function heroMatchCard(m) {
    const mainMarket = m.markets[0];
    const isLiveOrDone = m.status === 'finished' || m.status === 'live';
    return `
    <article class="hero-match" data-open-match="${m.id}" style="--c1:${crestColor(m.home)};--c2:${crestColor(m.away)}">
      <div class="hero-match__glow"></div>
      <div class="hero-match__top">
        <span class="hero-match__badge">🔥 Tête d'affiche</span>
        ${cornerBadge(m)}
      </div>
      <div class="muted small mt-8" style="position:relative;">${competitionLine(m)}</div>
      <div class="hero-match__body">
        <div class="team team--hero">
          ${crest(m.home, 56)}
          <div class="team__name team__name--hero">${m.home}</div>
        </div>
        <div class="hero-match__center">
          ${isLiveOrDone
            ? `<div class="hero-match__score">${m.scoreHome ?? 0} - ${m.scoreAway ?? 0}</div>`
            : `<div class="hero-match__vs">VS</div>`}
        </div>
        <div class="team team--hero">
          ${crest(m.away, 56)}
          <div class="team__name team__name--hero">${m.away}</div>
        </div>
      </div>
      ${mainMarket ? `<div class="hero-match__odds">${oddsButtons(m, mainMarket, true)}</div>` : `<div class="muted small center mt-16">Cotes à venir</div>`}
    </article>`;
  }

  // Ligne compacte façon "liste de cotes" (style Betclic/Winamax), utilisée
  // dans la page Matchs — plus dense qu'une carte, groupée par compétition.
  function matchRow(m) {
    const mainMarket = m.markets[0];
    const isLiveOrDone = m.status === 'finished' || m.status === 'live';
    return `
    <div class="match-row" data-open-match="${m.id}">
      <div class="match-row__status">
        ${m.status === 'live' ? `<span class="tag tag-live"><span class="pulse"></span>${m.minute ? ' ' + m.minute + "'" : ''}</span>`
          : m.status === 'finished' ? `<span class="tag tag-finished">Terminé</span>`
          : `<div class="match-row__time">${new Date(m.kickoff).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
             <div class="match-row__date">${new Date(m.kickoff).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</div>`}
      </div>
      <div class="match-row__teams">
        ${m.stage ? `<div class="match-row__stage">${m.stage}</div>` : ''}
        <div class="match-row__team">${crestMini(m.home)}<span>${m.home}</span>${isLiveOrDone ? `<b class="match-row__score">${m.scoreHome ?? 0}</b>` : ''}</div>
        <div class="match-row__team">${crestMini(m.away)}<span>${m.away}</span>${isLiveOrDone ? `<b class="match-row__score">${m.scoreAway ?? 0}</b>` : ''}</div>
      </div>
      <div class="match-row__odds">
        ${mainMarket && m.status !== 'finished' ? oddsButtons(m, mainMarket)
          : m.status === 'finished' ? `<span class="muted small">Clôturé</span>`
          : `<button class="btn btn-ghost btn-sm" data-open-match="${m.id}">Voir</button>`}
      </div>
    </div>`;
  }


  function openMatchDetail(matchId) {
    const m = Store.get().matches.find(x => x.id === matchId);
    if (!m) return;
    UI.openModal(`
      <div class="modal__head">
        <h3>${m.home} vs ${m.away}</h3>
        <button class="modal__close" onclick="UI.closeModal()">✕</button>
      </div>
      <div class="muted small mt-8 flex" style="justify-content:space-between;align-items:center;">
        <span>${competitionLine(m)}</span>${matchStatusTag(m)}
      </div>
      <div class="mt-16">
        ${m.markets.length ? m.markets.map(mk => `
          <div class="card market-card">
            <div style="font-weight:800;margin-bottom:10px;">${mk.label}</div>
            ${m.status === 'finished' ? '<div class="muted small">Marché clôturé</div>' : oddsButtons(m, mk)}
          </div>
        `).join('') : `<div class="empty"><div class="ic">🎯</div>Aucune cote disponible pour ce match pour le moment.</div>`}
      </div>
    `);
    wireOddsButtons(document.getElementById('modalRoot'));
  }

  function wireOddsButtons(root) {
    root.querySelectorAll('[data-bet]').forEach(btn => {
      btn.addEventListener('click', () => {
        const matchId = btn.dataset.match, marketId = btn.dataset.market, optionKey = btn.dataset.option;
        const m = Store.get().matches.find(x => x.id === matchId);
        const mk = m.markets.find(e => e.id === marketId);
        const opt = mk.options.find(o => o.key === optionKey);
        btn.classList.add('odds-btn--pop');
        setTimeout(() => btn.classList.remove('odds-btn--pop'), 260);
        UI.addToBetslip({
          matchId, marketId, optionKey, odds: opt.odds,
          label: `${mk.label} — ${opt.label}`,
          matchLabel: `${m.home} - ${m.away}`,
        });
      });
    });
    root.querySelectorAll('[data-open-match]').forEach(el => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-bet]')) return;
      openMatchDetail(el.dataset.openMatch);
    }));
  }

  function refreshOddsSelection() {
    document.querySelectorAll('[data-bet]').forEach(btn => {
      const selected = UI.isSelected(btn.dataset.market, btn.dataset.option);
      btn.classList.toggle('selected', selected);
    });
  }

  function emptyMatchesState(text) {
    return `<div class="empty"><div class="ic">🏟️</div>${text}</div>`;
  }

  // ---------- HOME ----------
  function home(el) {
    const state = Store.get();
    const user = Store.currentUser();
    const matches = state.matches;
    const hero = matches.find(m => m.featured) || null;
    const featured = matches.filter(m => m.featured && m.id !== (hero && hero.id));
    const live = matches.filter(m => m.status === 'live');
    const upcoming = matches.filter(m => m.status === 'upcoming');
    const comps = [...new Set(matches.map(m => m.competition).filter(Boolean))];

    el.innerHTML = `
      <section class="hero">
        <div class="eyebrow">100% fictif · sans argent réel</div>
        <h1>Pronostique. <span>Gagne des Oddix.</span> Grimpe le classement.</h1>
        <p>Pronostix est un simulateur de paris sportifs entre amis. Aucune transaction réelle, aucun retrait : juste du jeu, des défis et du fun.</p>
        <div class="hero__stats">
          <div class="hero__stat"><b>${matches.length}</b><span>Matchs actifs</span></div>
          <div class="hero__stat"><b>${live.length}</b><span>En direct</span></div>
          ${user ? `<div class="hero__stat"><b>${fmtOx(user.balance)}</b><span>Ton solde</span></div>` : ''}
        </div>
      </section>

      ${comps.length ? `
      <section class="pill-tabs mt-8" style="margin-bottom:22px;">
        <span class="pill-tab active">🔥 Les plus populaires</span>
        ${comps.slice(0, 5).map(c => `<span class="pill-tab" data-route="matches">🏆 ${c}</span>`).join('')}
      </section>` : ''}

      ${hero ? `
      <section class="section">
        ${heroMatchCard(hero)}
      </section>` : ''}

      ${live.length ? `
      <section class="section">
        <div class="section__head"><h2 class="section__title">🔴 En direct</h2><span class="section__link" data-route="matches">Tout voir</span></div>
        <div class="rail">${live.map(m => matchCard(m)).join('')}</div>
      </section>` : ''}

      ${featured.length ? `
      <section class="section">
        <div class="section__head"><h2 class="section__title">⭐ Matchs en vedette</h2><span class="section__link" data-route="matches">Tout voir</span></div>
        <div class="rail">${featured.map(m => matchCard(m)).join('')}</div>
      </section>` : ''}

      <section class="section">
        <div class="section__head"><h2 class="section__title">📅 Prochains matchs</h2><span class="section__link" data-route="matches">Tout voir</span></div>
        ${upcoming.length ? `<div class="grid">${upcoming.slice(0, 6).map(m => matchCard(m)).join('')}</div>`
          : emptyMatchesState('Aucun match n\'a encore été créé par l\'administrateur. Reviens bientôt !')}
      </section>

      <section class="section">
        <div class="fictive-banner">
          <span class="ic">🛡️</span>
          <div>Pronostix est une application <b>de démonstration</b>. La monnaie Oddix n'a aucune valeur réelle, ne peut être ni achetée, ni retirée, ni échangée contre de l'argent. <span class="section__link" data-route="legal">En savoir plus</span></div>
        </div>
      </section>
    `;
    wireOddsButtons(el);
  }

  // ---------- MATCHS ----------
  let matchesFilter = { comp: 'all', status: 'all' };
  function matches(el) {
    const state = Store.get();
    const comps = [...new Set(state.matches.map(m => m.competition).filter(Boolean))];
    const list = state.matches.filter(m =>
      (matchesFilter.comp === 'all' || m.competition === matchesFilter.comp) &&
      (matchesFilter.status === 'all' || m.status === matchesFilter.status)
    );
    const statusOptions = [
      ['all', 'Tous', '🔥'], ['live', 'En direct', '🔴'], ['upcoming', 'À venir', '📅'], ['finished', 'Terminés', '🏁'],
    ];

    // Regroupement par compétition, dans l'ordre d'apparition des matchs
    const groups = [];
    list.forEach(m => {
      const key = m.competition || 'Autres matchs';
      let g = groups.find(g => g.key === key);
      if (!g) { g = { key, items: [] }; groups.push(g); }
      g.items.push(m);
    });

    el.innerHTML = `
      <section class="section">
        <h2 class="section__title mt-8" style="margin-bottom:14px;">Tous les matchs</h2>
        <div class="pill-tabs">
          ${statusOptions.map(([s, label, icon]) => `<span class="pill-tab ${matchesFilter.status === s ? 'active' : ''}" data-status="${s}">${icon} ${label}</span>`).join('')}
        </div>
        ${comps.length ? `
        <div class="pill-tabs mt-8" style="margin-bottom:18px;">
          <span class="pill-tab pill-tab--outline ${matchesFilter.comp === 'all' ? 'active' : ''}" data-comp="all">Toutes compétitions</span>
          ${comps.map(c => `<span class="pill-tab pill-tab--outline ${matchesFilter.comp === c ? 'active' : ''}" data-comp="${c}">🏆 ${c}</span>`).join('')}
        </div>` : '<div class="mt-16"></div>'}

        ${groups.length ? groups.map(g => `
          <div class="match-group">
            <div class="match-group__header"><span>⚽</span> ${g.key}</div>
            <div class="match-list">${g.items.map(m => matchRow(m)).join('')}</div>
          </div>
        `).join('') : emptyMatchesState('Aucun match ne correspond à ce filtre pour le moment.')}
      </section>
    `;
    el.querySelectorAll('[data-comp]').forEach(t => t.addEventListener('click', () => { matchesFilter.comp = t.dataset.comp; matches(el); }));
    el.querySelectorAll('[data-status]').forEach(t => t.addEventListener('click', () => { matchesFilter.status = t.dataset.status; matches(el); }));
    wireOddsButtons(el);
  }

  // ---------- PARI RAPIDE ----------
  function quickbet(el) {
    const state = Store.get();
    const picks = state.matches.filter(m => m.status !== 'finished' && m.markets.length).slice(0, 6);
    el.innerHTML = `
      <section class="section">
        <div class="eyebrow">Pari en un clic</div>
        <h2 class="section__title" style="margin-bottom:4px;">Pari rapide</h2>
        <p class="muted small" style="margin:0 0 16px;">Choisis une cote, ajuste ta mise fictive, valide en un instant.</p>
        ${picks.length ? `<div class="grid">
          ${picks.map(m => {
            const mk = m.markets[0];
            const best = mk.options.reduce((a,b) => a.odds > b.odds ? a : b);
            return `
            <div class="card">
              <div class="flex" style="justify-content:space-between;align-items:center;">
                <div class="small muted">${m.competition || ''}</div>
                ${matchStatusTag(m)}
              </div>
              <div style="font-weight:800;margin:8px 0 12px;">${m.home} vs ${m.away}</div>
              <button class="btn btn-primary btn-block quick-pick" data-match="${m.id}" data-market="${mk.id}" data-option="${best.key}">
                ⚡ ${best.label} @ ${best.odds.toFixed(2)}
              </button>
            </div>`;
          }).join('')}
        </div>` : emptyMatchesState('Aucun match avec des cotes disponibles pour le moment.')}
      </section>
    `;
    el.querySelectorAll('.quick-pick').forEach(btn => btn.addEventListener('click', () => {
      const m = state.matches.find(x => x.id === btn.dataset.match);
      const mk = m.markets.find(e => e.id === btn.dataset.market);
      const opt = mk.options.find(o => o.key === btn.dataset.option);
      UI.addToBetslip({
        matchId: m.id, marketId: mk.id, optionKey: opt.key, odds: opt.odds,
        label: `${mk.label} — ${opt.label}`, matchLabel: `${m.home} - ${m.away}`,
      });
      document.getElementById('betslipPanel').classList.remove('hidden');
    }));
  }

  // ---------- AUTH ----------
  let authMode = 'login';
  function auth(el) {
    if (Store.currentUser()) { App.navigate('account'); return; }
    el.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-tabs">
          <button class="${authMode === 'login' ? 'active' : ''}" data-mode="login">Connexion</button>
          <button class="${authMode === 'register' ? 'active' : ''}" data-mode="register">Inscription</button>
        </div>
        <div id="authForm"></div>
        <div class="card mt-16 small muted">
          Comptes de démo : <b>JoueurDemo</b> / mot de passe <b>demo1234</b> — ou <b>Admin</b> / <b>admin1234</b> pour le pannel admin.
        </div>
      </div>
    `;
    el.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { authMode = b.dataset.mode; auth(el); }));
    renderAuthForm();

    function renderAuthForm() {
      const form = document.getElementById('authForm');
      if (authMode === 'login') {
        form.innerHTML = `
          <div id="authError"></div>
          <div class="field"><label>Pseudo ou email</label><input id="loginId" type="text" placeholder="JoueurDemo"></div>
          <div class="field"><label>Mot de passe</label><input id="loginPw" type="password" placeholder="••••••••"></div>
          <button class="btn btn-primary btn-block" id="loginBtn">Se connecter</button>
        `;
        document.getElementById('loginBtn').addEventListener('click', () => {
          const res = Store.login(document.getElementById('loginId').value.trim(), document.getElementById('loginPw').value);
          if (!res.ok) { document.getElementById('authError').innerHTML = `<div class="form-error">${res.error}</div>`; return; }
          UI.toast(`Bienvenue ${res.user.username} !`);
          App.navigate(res.user.isAdmin ? 'admin' : 'home');
        });
      } else {
        form.innerHTML = `
          <div id="authError"></div>
          <div class="field"><label>Pseudo</label><input id="regUser" type="text" placeholder="TonPseudo"></div>
          <div class="field"><label>Email</label><input id="regEmail" type="email" placeholder="toi@exemple.com"></div>
          <div class="field"><label>Mot de passe</label><input id="regPw" type="password" placeholder="••••••••"></div>
          <div class="muted small mt-8" style="margin-bottom:12px;">En t'inscrivant tu reçois 1000 ${CURRENCY_SYMBOL} de bienvenue (monnaie fictive, sans valeur réelle).</div>
          <button class="btn btn-primary btn-block" id="regBtn">Créer mon compte</button>
        `;
        document.getElementById('regBtn').addEventListener('click', () => {
          const res = Store.register({
            username: document.getElementById('regUser').value.trim(),
            email: document.getElementById('regEmail').value.trim(),
            password: document.getElementById('regPw').value,
          });
          if (!res.ok) { document.getElementById('authError').innerHTML = `<div class="form-error">${res.error}</div>`; return; }
          UI.toast(`Compte créé, bienvenue ${res.user.username} !`);
          App.navigate('home');
        });
      }
    }
  }

  // ---------- COMPTE ----------
  let accountTab = 'profil';
  function account(el) {
    const user = Store.currentUser();
    if (!user) { App.navigate('auth'); return; }
    const bets = Store.userBets(user.id);
    const frame = user.equippedFrame ? Store.get().shopItems.find(i => i.id === user.equippedFrame) : null;

    el.innerHTML = `
      <section class="section">
        <div class="card">
          <div class="profile-head">
            <div class="avatar-frame" style="${frame ? 'border-color:var(--yellow)' : ''}">${user.avatar}</div>
            <div>
              <h2 style="font-size:20px;">${user.username}</h2>
              <span class="level-badge">Niveau ${user.level}</span>
            </div>
          </div>
          <div class="stat-grid">
            <div class="stat-box"><b>${fmtOx(user.balance)}</b><span>Solde</span></div>
            <div class="stat-box"><b>${bets.length}</b><span>Paris</span></div>
            <div class="stat-box"><b>${user.streak}</b><span>Série bonus</span></div>
          </div>
        </div>

        <div class="tabs mt-16">
          ${['profil','historique','parametres'].map(t => `<div class="tab ${accountTab===t?'active':''}" data-tab="${t}">${t === 'profil' ? 'Profil' : t === 'historique' ? 'Historique' : 'Paramètres'}</div>`).join('')}
        </div>
        <div id="accountTabBody"></div>
      </section>
    `;
    el.querySelectorAll('[data-tab]').forEach(t => t.addEventListener('click', () => { accountTab = t.dataset.tab; account(el); }));
    renderTabBody();

    function renderTabBody() {
      const body = document.getElementById('accountTabBody');
      if (accountTab === 'profil') {
        body.innerHTML = `
          <div class="card">
            <div style="font-weight:800;margin-bottom:8px;">Inventaire (${user.inventory.length})</div>
            ${user.inventory.length ? `<div class="grid">${user.inventory.map(id => {
              const it = Store.get().shopItems.find(i => i.id === id);
              if (!it) return '';
              const equipped = user.equippedFrame === id || user.equippedTheme === id;
              return `<div class="shop-card"><div class="shop-card__icon">${it.icon}</div><div class="small">${it.name}</div>
                ${(it.type === 'frame' || it.type === 'theme') ? `<button class="btn btn-sm ${equipped ? 'btn-secondary' : 'btn-primary'}" data-equip="${id}">${equipped ? 'Équipé' : 'Équiper'}</button>` : ''}
              </div>`;
            }).join('')}</div>` : `<div class="empty"><div class="ic">🎒</div>Ton inventaire est vide. Direction la boutique !</div>`}
          </div>`;
        body.querySelectorAll('[data-equip]').forEach(b => b.addEventListener('click', () => {
          Store.equipItem(user.id, b.dataset.equip); account(el);
        }));
      } else if (accountTab === 'historique') {
        body.innerHTML = `
          <div class="card">
            ${bets.length ? bets.map(b => `
              <div class="bet-row">
                <div>
                  <div class="small" style="font-weight:700;">${b.label}</div>
                  <div class="muted small">Mise ${fmtOx(b.stake)} · Cote ${b.odds.toFixed(2)} · ${fmtDate(b.placedAt)}</div>
                </div>
                <span class="bet-row__status status-${b.status}">${b.status === 'won' ? 'Gagné' : b.status === 'lost' ? 'Perdu' : 'En attente'}</span>
              </div>
            `).join('') : `<div class="empty"><div class="ic">🎫</div>Aucun pari pour le moment.</div>`}
          </div>`;
      } else {
        body.innerHTML = `
          <div class="card">
            <div class="field"><label>Pseudo</label><input value="${user.username}" disabled></div>
            <div class="field"><label>Email</label><input value="${user.email}" disabled></div>
            <div class="field"><label>Avatar</label>
              <div class="flex gap-8" style="flex-wrap:wrap;">
                ${['🙂','🦁','🐺','🦊','🧑','🐯','🐸','🦅'].map(a => `<button class="icon-btn" data-avatar="${a}" style="font-size:18px;">${a}</button>`).join('')}
              </div>
            </div>
            <button class="btn btn-danger btn-block mt-16" id="logoutBtn">Se déconnecter</button>
          </div>`;
        body.querySelectorAll('[data-avatar]').forEach(b => b.addEventListener('click', () => {
          user.avatar = b.dataset.avatar; Store.persist(); UI.renderTopbar(); account(el);
        }));
        document.getElementById('logoutBtn').addEventListener('click', () => { Store.logout(); UI.toast('Déconnecté.'); App.navigate('home'); });
      }
    }
  }

  // ---------- AMIS ----------
  let friendsTab = 'liste';
  function friends(el) {
    const user = Store.currentUser();
    if (!user) { App.navigate('auth'); return; }
    const state = Store.get();
    const myFriends = user.friends.map(id => state.users.find(u => u.id === id)).filter(Boolean);
    const requests = user.friendRequests.map(id => state.users.find(u => u.id === id)).filter(Boolean);
    const leaderboard = [...myFriends, user].sort((a, b) => b.balance - a.balance);

    el.innerHTML = `
      <section class="section">
        <div class="section__head"><h2 class="section__title">Amis</h2><button class="btn btn-primary btn-sm" id="addFriendBtn">+ Ajouter</button></div>
        <div class="tabs">
          <div class="tab ${friendsTab==='liste'?'active':''}" data-ftab="liste">Ma liste (${myFriends.length})</div>
          <div class="tab ${friendsTab==='demandes'?'active':''}" data-ftab="demandes">Demandes ${requests.length ? `(${requests.length})` : ''}</div>
          <div class="tab ${friendsTab==='classement'?'active':''}" data-ftab="classement">Classement</div>
        </div>
        <div id="friendsBody"></div>
      </section>
    `;
    el.querySelectorAll('[data-ftab]').forEach(t => t.addEventListener('click', () => { friendsTab = t.dataset.ftab; friends(el); }));
    document.getElementById('addFriendBtn').addEventListener('click', () => {
      UI.openModal(`
        <div class="modal__head"><h3>Ajouter un ami</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
        <div id="addFriendError"></div>
        <div class="field"><label>Pseudo de ton ami</label><input id="addFriendInput" placeholder="Ex: AlexPronos"></div>
        <button class="btn btn-primary btn-block" id="sendFriendBtn">Envoyer la demande</button>
      `);
      document.getElementById('sendFriendBtn').addEventListener('click', () => {
        const res = Store.sendFriendRequest(user.id, document.getElementById('addFriendInput').value.trim());
        if (!res.ok) { document.getElementById('addFriendError').innerHTML = `<div class="form-error">${res.error}</div>`; return; }
        UI.toast('Demande envoyée !'); UI.closeModal(); friends(el);
      });
    });
    renderBody();

    function renderBody() {
      const body = document.getElementById('friendsBody');
      if (friendsTab === 'liste') {
        body.innerHTML = myFriends.length ? myFriends.map(f => `
          <div class="friend-row">
            <div class="fav">${f.avatar}</div>
            <div class="friend-row__meta"><b>${f.username}</b><div class="muted small">Niveau ${f.level} · ${fmtOx(f.balance)}</div></div>
            <div class="friend-row__actions">
              <button class="btn btn-ghost btn-sm" data-remove-friend="${f.id}">Retirer</button>
              <button class="btn btn-ghost btn-sm" data-block-friend="${f.id}">Bloquer</button>
            </div>
          </div>
        `).join('') : `<div class="empty"><div class="ic">👥</div>Pas encore d'amis. Envoie une demande !</div>`;
        body.querySelectorAll('[data-remove-friend]').forEach(b => b.addEventListener('click', () => { Store.removeFriend(user.id, b.dataset.removeFriend); friends(el); }));
        body.querySelectorAll('[data-block-friend]').forEach(b => b.addEventListener('click', () => { Store.blockUser(user.id, b.dataset.blockFriend); UI.toast('Utilisateur bloqué.'); friends(el); }));
      } else if (friendsTab === 'demandes') {
        body.innerHTML = requests.length ? requests.map(r => `
          <div class="friend-row">
            <div class="fav">${r.avatar}</div>
            <div class="friend-row__meta"><b>${r.username}</b><div class="muted small">Souhaite devenir ton ami</div></div>
            <div class="friend-row__actions">
              <button class="btn btn-primary btn-sm" data-accept="${r.id}">Accepter</button>
              <button class="btn btn-ghost btn-sm" data-decline="${r.id}">Refuser</button>
            </div>
          </div>
        `).join('') : `<div class="empty"><div class="ic">📬</div>Aucune demande en attente.</div>`;
        body.querySelectorAll('[data-accept]').forEach(b => b.addEventListener('click', () => { Store.respondFriendRequest(user.id, b.dataset.accept, true); UI.toast('Ami ajouté !'); friends(el); }));
        body.querySelectorAll('[data-decline]').forEach(b => b.addEventListener('click', () => { Store.respondFriendRequest(user.id, b.dataset.decline, false); friends(el); }));
      } else {
        body.innerHTML = `<div class="card">${leaderboard.map((u, i) => `
          <div class="leaderboard-row ${u.id === user.id ? 'me' : ''}">
            <div class="leaderboard-rank">${i + 1}</div>
            <div class="fav">${u.avatar}</div>
            <div class="friend-row__meta"><b>${u.username}${u.id === user.id ? ' (toi)' : ''}</b></div>
            <b style="color:var(--yellow)">${fmtOx(u.balance)}</b>
          </div>`).join('')}</div>`;
      }
    }
  }

  // ---------- BOUTIQUE ----------
  let shopFilter = 'all';
  function shop(el) {
    const user = Store.currentUser();
    const state = Store.get();
    const items = state.shopItems.filter(i => shopFilter === 'all' || i.type === shopFilter);
    const types = [...new Set(state.shopItems.map(i => i.type))];
    const typeLabel = { frame: 'Cadres', avatar: 'Avatars', theme: 'Thèmes', badge: 'Badges', animation: 'Animations' };

    el.innerHTML = `
      <section class="section">
        <div class="eyebrow">Boutique fictive</div>
        <h2 class="section__title" style="margin-bottom:4px;">Boutique</h2>
        <p class="muted small" style="margin:0 0 16px;">Échange tes Oddix contre des cosmétiques. Aucun objet n'a de valeur réelle.</p>
        <div class="tabs">
          <div class="tab ${shopFilter==='all'?'active':''}" data-shopfilter="all">Tout</div>
          ${types.map(t => `<div class="tab ${shopFilter===t?'active':''}" data-shopfilter="${t}">${typeLabel[t] || t}</div>`).join('')}
        </div>
        <div class="grid">
          ${items.map(it => {
            const owned = user && user.inventory.includes(it.id);
            return `
            <div class="shop-card">
              <div class="shop-card__icon">${it.icon}</div>
              <div style="font-weight:700;font-size:13px;">${it.name}</div>
              <div class="rarity rarity-${it.rarity}">${it.rarity}</div>
              <div class="price-tag">◆ ${it.price}</div>
              ${owned ? `<button class="btn btn-secondary btn-sm" disabled>Possédé</button>`
                      : `<button class="btn btn-primary btn-sm" data-buy="${it.id}">Acheter</button>`}
            </div>`;
          }).join('')}
        </div>
      </section>
    `;
    el.querySelectorAll('[data-shopfilter]').forEach(t => t.addEventListener('click', () => { shopFilter = t.dataset.shopfilter; shop(el); }));
    el.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
      if (!user) { App.navigate('auth'); return; }
      const res = Store.buyItem(user.id, b.dataset.buy);
      if (!res.ok) { UI.toast(res.error, 'error'); return; }
      UI.toast('Objet acheté !'); UI.renderTopbar(); shop(el);
    }));
  }

  // ---------- BONUS QUOTIDIEN ----------
  let bonusTimer = null;
  function bonus(el) {
    const user = Store.currentUser();
    if (!user) { App.navigate('auth'); return; }
    const schedule = Store.get().dailyBonus;
    const canClaim = Store.canClaimBonus(user);

    el.innerHTML = `
      <section class="section">
        <div class="eyebrow">Récompense de connexion</div>
        <h2 class="section__title" style="margin-bottom:4px;">Bonus quotidien</h2>
        <p class="muted small" style="margin:0 0 16px;">Reviens chaque jour pour augmenter ta série et débloquer un multiplicateur.</p>
        <div class="card center">
          <div class="muted small">Série actuelle</div>
          <div class="display" style="font-size:30px;color:var(--yellow);margin:6px 0;">${user.streak} / 7 jours</div>
          ${canClaim ? `<button class="btn btn-primary" id="claimBtn">🎁 Réclamer mon bonus</button>`
                     : `<div class="muted small">Prochain bonus dans</div><div class="countdown" id="countdown">--:--:--</div>`}
        </div>
        <div class="bonus-strip mt-16">
          ${schedule.map(d => `
            <div class="bonus-day ${d.day === (canClaim ? user.streak + 1 : user.streak) ? 'today' : ''} ${d.day <= user.streak && !canClaim ? 'claimed' : ''}">
              <div class="muted small">Jour ${d.day}</div>
              <b>◆${Math.round(d.amount * d.multiplier)}</b>
              <div class="muted small">x${d.multiplier}</div>
            </div>`).join('')}
        </div>
        <div class="card mt-16 small muted">Règles : un bonus par jour civil. Manquer un jour réinitialise la série au jour 1. Le multiplicateur augmente la récompense de base selon ta série.</div>
      </section>
    `;
    const claimBtn = document.getElementById('claimBtn');
    if (claimBtn) claimBtn.addEventListener('click', () => {
      const res = Store.claimBonus(user.id);
      if (!res.ok) { UI.toast(res.error, 'error'); return; }
      UI.toast(`+${fmtOx(res.gain)} bonus jour ${res.streak} !`, 'win');
      UI.renderTopbar();
      bonus(el);
    });
    if (bonusTimer) clearInterval(bonusTimer);
    const cd = document.getElementById('countdown');
    if (cd) {
      const tick = () => {
        const ms = Store.nextBonusIn(user);
        const h = String(Math.floor(ms / 3600000)).padStart(2,'0');
        const m = String(Math.floor((ms % 3600000) / 60000)).padStart(2,'0');
        const s = String(Math.floor((ms % 60000) / 1000)).padStart(2,'0');
        cd.textContent = `${h}:${m}:${s}`;
      };
      tick();
      bonusTimer = setInterval(tick, 1000);
    }
  }

  // ---------- FAQ ----------
  function faq(el) {
    const items = [
      ['Pronostix, c\'est de l\'argent réel ?', 'Non. Aucune fonctionnalité de dépôt, paiement ou retrait n\'existe. Les Oddix n\'ont aucune valeur monétaire et ne peuvent pas être convertis.'],
      ['Comment gagner des Oddix ?', 'Via le bonus quotidien, des défis, et en gagnant des paris fictifs.'],
      ['Puis-je perdre mon compte si je perds tous mes Oddix ?', 'Non, ton compte reste actif. Tu peux continuer à réclamer le bonus quotidien pour reconstituer ton solde.'],
      ['Comment sont fixées les cotes ?', 'Toutes les cotes et tous les matchs sont créés manuellement par l\'équipe d\'administration, jamais générés aléatoirement.'],
      ['Comment ajouter un ami ?', 'Depuis l\'onglet Amis, clique sur "+ Ajouter" et entre son pseudo.'],
      ['Puis-je échanger mes objets de boutique contre de l\'argent ?', 'Non, les objets cosmétiques n\'ont aucune valeur réelle et ne sont pas transférables.'],
    ];
    el.innerHTML = `
      <section class="section">
        <h2 class="section__title" style="margin-bottom:14px;">FAQ & Règles</h2>
        ${items.map(([q,a]) => `<div class="card"><div style="font-weight:800;margin-bottom:6px;">${q}</div><div class="muted small">${a}</div></div>`).join('')}
      </section>
    `;
  }

  // ---------- LEGAL ----------
  function legal(el) {
    el.innerHTML = `
      <section class="section">
        <h2 class="section__title" style="margin-bottom:14px;">Sécurité & rappel important</h2>
        <div class="fictive-banner mt-8" style="margin-bottom:16px;">
          <span class="ic">🛡️</span>
          <div><b>Pronostix est une application 100% fictive de démonstration.</b> Elle ne propose aucun jeu d'argent réel.</div>
        </div>
        <div class="card">
          <b>Ce que Pronostix n'est pas :</b>
          <ul class="muted small">
            <li>Pas de dépôt d'argent réel</li>
            <li>Pas de retrait ni de conversion de la monnaie virtuelle</li>
            <li>Pas de paiement, pas d'achat intégré</li>
            <li>Pas un opérateur de jeux d'argent agréé</li>
          </ul>
        </div>
        <div class="card">
          <b>Objectif de l'application :</b>
          <p class="muted small">Pronostix simule l'expérience d'un pari sportif à des fins de divertissement, de démonstration technique et de jeu social entre amis, avec une monnaie fictive appelée Oddix.</p>
        </div>
        <div class="card">
          <b>Jeu responsable</b>
          <p class="muted small">Même fictif, un usage excessif d'une application de paris peut créer des habitudes. Si tu ressens le besoin de jouer à de véritables jeux d'argent, pense au jeu responsable et n'hésite pas à consulter des ressources d'aide dédiées dans ton pays.</p>
        </div>
      </section>
    `;
  }

  return {
    home, matches, quickbet, auth, account, friends, shop, bonus, faq, legal,
    refreshOddsSelection, openMatchDetail,
  };
})();
