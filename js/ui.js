/* ==========================================================================
   PRONOSTIX — UI helpers (toasts, modales, navigation, ticket de pari)
   ========================================================================== */

const UI = (function () {
  let betslip = []; // { matchId, marketId, optionKey, label, odds, matchLabel, stake }

  function fmtOx(n) {
    return Math.round(n).toLocaleString('fr-FR') + ' ' + CURRENCY_SYMBOL;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) + ' à ' +
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  // Génère une couleur stable (déterministe) à partir d'un nom d'équipe,
  // pour afficher un blason coloré même sans image fournie par l'admin.
  const CREST_PALETTE = ['#E8262E', '#FFD400', '#1B6FE3', '#21C17C', '#7A5CFA', '#FF7A1A', '#0FB8C9', '#C21E56'];
  function crestColor(name) {
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    return CREST_PALETTE[hash % CREST_PALETTE.length];
  }
  function crestInitials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    return parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  }

  function toast(text, type) {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    const icon = type === 'win' ? '🎉' : type === 'error' ? '⚠️' : 'ℹ️';
    el.innerHTML = `<span>${icon}</span><span>${text}</span>`;
    stack.appendChild(el);
    setTimeout(() => { el.classList.add('toast--out'); setTimeout(() => el.remove(), 300); }, 3200);
  }

  function winFlash(amount) {
    const root = document.getElementById('winFlashRoot');
    root.innerHTML = `
      <div class="win-flash">
        <div class="win-flash__card">
          <div style="font-size:40px;">🏆</div>
          <h2 style="margin-top:10px;">Pari gagné !</h2>
          <p class="muted" style="margin:8px 0 0;">+${fmtOx(amount)} crédités sur ton solde fictif</p>
        </div>
      </div>`;
    setTimeout(() => { root.innerHTML = ''; }, 2200);
  }

  function openModal(html) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `<div class="modal-overlay" id="modalOverlay"><div class="modal">${html}</div></div>`;
    root.querySelector('#modalOverlay').addEventListener('click', (e) => {
      if (e.target.id === 'modalOverlay') closeModal();
    });
    requestAnimationFrame(() => root.querySelector('.modal-overlay').classList.add('is-open'));
  }
  function closeModal() {
    const root = document.getElementById('modalRoot');
    const overlay = root.querySelector('.modal-overlay');
    if (!overlay) { root.innerHTML = ''; return; }
    overlay.classList.remove('is-open');
    setTimeout(() => { root.innerHTML = ''; }, 180);
  }

  function renderTopbar() {
    const user = Store.currentUser();
    const el = document.getElementById('topbarActions');
    if (!user) {
      el.innerHTML = `<button class="btn btn-primary btn-sm" data-route="auth">Connexion</button>`;
      return;
    }
    const unread = Store.userNotifications(user.id).filter(n => !n.read).length;
    el.innerHTML = `
      <div class="balance-pill" data-route="bonus" title="Voir le bonus quotidien">
        <span class="coin">◆</span> ${fmtOx(user.balance)}
      </div>
      <button class="icon-btn" id="notifBtn" aria-label="Notifications">🔔${unread ? '<span class="dot"></span>' : ''}</button>
      <button class="icon-btn" data-route="account" aria-label="Mon compte">${user.avatar}</button>
    `;
    el.querySelector('#notifBtn').addEventListener('click', showNotifications);
  }

  function showNotifications() {
    const user = Store.currentUser();
    if (!user) return;
    const notifs = Store.userNotifications(user.id);
    Store.markNotificationsRead(user.id);
    renderTopbar();
    openModal(`
      <div class="modal__head"><h3>Notifications</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
      ${notifs.length ? notifs.map(n => `
        <div class="card" style="margin-bottom:8px;">
          <div class="small">${n.text}</div>
          <div class="muted small mt-8">${fmtDate(n.date)}</div>
        </div>`).join('') : `<div class="empty"><div class="ic">🔕</div>Aucune notification pour le moment.</div>`}
    `);
  }

  const NAV_ITEMS = [
    { route: 'home', label: 'Accueil', icon: '🏠' },
    { route: 'matches', label: 'Matchs', icon: '⚽' },
    { route: 'quickbet', label: 'Pari rapide', icon: '⚡' },
    { route: 'friends', label: 'Amis', icon: '👥' },
    { route: 'account', label: 'Compte', icon: '🙂' },
  ];

  function renderBottomNav(active) {
    const nav = document.getElementById('bottomNav');
    nav.innerHTML = NAV_ITEMS.map(i => `
      <button class="nav-item ${active === i.route ? 'active' : ''}" data-route="${i.route}">
        <span class="ic">${i.icon}</span>${i.label}
      </button>`).join('');
  }

  // ---------- Betslip ----------
  function addToBetslip(sel) {
    const exists = betslip.find(b => b.marketId === sel.marketId);
    if (exists) {
      if (exists.optionKey === sel.optionKey) {
        betslip = betslip.filter(b => b.marketId !== sel.marketId); // toggle off
        renderBetslip();
        return;
      }
      exists.optionKey = sel.optionKey;
      exists.label = sel.label;
      exists.odds = sel.odds;
    } else {
      betslip.push({ ...sel, stake: 100 });
    }
    renderBetslip();
    if (typeof Pages !== 'undefined' && Pages.refreshOddsSelection) Pages.refreshOddsSelection();
  }

  function removeFromBetslip(marketId) {
    betslip = betslip.filter(b => b.marketId !== marketId);
    renderBetslip();
    if (typeof Pages !== 'undefined' && Pages.refreshOddsSelection) Pages.refreshOddsSelection();
  }

  function isSelected(marketId, optionKey) {
    return betslip.some(b => b.marketId === marketId && b.optionKey === optionKey);
  }

  function betslipTotalStake() {
    return betslip.reduce((s, b) => s + (Number(b.stake) || 0), 0);
  }

  function renderBetslip() {
    const fab = document.getElementById('betslipFab');
    const panel = document.getElementById('betslipPanel');
    const count = document.getElementById('betslipCount');
    count.textContent = betslip.length;
    if (betslip.length === 0) {
      fab.classList.add('hidden');
      panel.classList.add('hidden');
      panel.innerHTML = '';
      return;
    }
    fab.classList.remove('hidden');

    const user = Store.currentUser();
    panel.innerHTML = `
      <div class="betslip__head"><span>🎟️ Ticket (${betslip.length})</span><button class="modal__close" style="color:#14151A" id="betslipCloseBtn">✕</button></div>
      <div class="betslip__body">
        ${betslip.map(b => `
          <div class="betslip__item">
            <div class="betslip__item-top">
              <span>${b.matchLabel}</span>
              <span class="betslip__remove" data-remove="${b.marketId}">Retirer</span>
            </div>
            <div class="muted small">${b.label} — cote <b style="color:var(--yellow)">${b.odds.toFixed(2)}</b></div>
            <input type="number" min="10" step="10" class="stake-input" style="margin-top:8px;" value="${b.stake}" data-stake="${b.marketId}" placeholder="Mise en ${CURRENCY_SYMBOL}">
          </div>
        `).join('')}
      </div>
      <div class="betslip__foot">
        <div class="flex" style="justify-content:space-between;font-size:13px;margin-bottom:8px;">
          <span class="muted">Mise totale</span><b>${fmtOx(betslipTotalStake())}</b>
        </div>
        <div class="flex" style="justify-content:space-between;font-size:13px;margin-bottom:12px;">
          <span class="muted">Gain potentiel</span><b style="color:var(--green)">${fmtOx(betslip.reduce((s,b)=> s + (Number(b.stake)||0)*b.odds, 0))}</b>
        </div>
        ${user ? `<button class="btn btn-primary btn-block" id="confirmBetsBtn">Valider ${betslip.length > 1 ? 'les paris' : 'le pari'}</button>`
               : `<button class="btn btn-primary btn-block" data-route="auth">Se connecter pour parier</button>`}
      </div>
    `;
    panel.classList.remove('hidden');

    panel.querySelectorAll('[data-remove]').forEach(el => el.addEventListener('click', () => removeFromBetslip(el.dataset.remove)));
    panel.querySelectorAll('[data-stake]').forEach(el => el.addEventListener('input', () => {
      const item = betslip.find(b => b.marketId === el.dataset.stake);
      if (item) item.stake = el.value;
      renderBetslip();
    }));
    const closeBtn = panel.querySelector('#betslipCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => panel.classList.add('hidden'));
    const confirmBtn = panel.querySelector('#confirmBetsBtn');
    if (confirmBtn) confirmBtn.addEventListener('click', confirmBets);
  }

  function toggleBetslipPanel() {
    document.getElementById('betslipPanel').classList.toggle('hidden');
  }

  function confirmBets() {
    const user = Store.currentUser();
    if (!user) { App.navigate('auth'); return; }
    let anyError = null;
    const placed = [];
    for (const b of betslip) {
      const res = Store.placeBet(user.id, b.matchId, b.marketId, b.optionKey, b.stake);
      if (!res.ok) { anyError = res.error; break; }
      placed.push(res.bet);
    }
    if (anyError) {
      toast(anyError, 'error');
      return;
    }
    betslip = [];
    renderBetslip();
    renderTopbar();
    toast(`${placed.length} pari(s) validé(s) avec succès !`);
    if (typeof Pages !== 'undefined' && Pages.refreshOddsSelection) Pages.refreshOddsSelection();
    App.rerender();
  }

  function clearBetslip() { betslip = []; renderBetslip(); }
  function getBetslip() { return betslip; }

  return {
    fmtOx, fmtDate, crestColor, crestInitials, toast, winFlash, openModal, closeModal,
    renderTopbar, renderBottomNav, NAV_ITEMS,
    addToBetslip, removeFromBetslip, isSelected, renderBetslip, toggleBetslipPanel, clearBetslip, getBetslip,
  };
})();
