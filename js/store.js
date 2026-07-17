/* ==========================================================================
   PRONOSTIX — Store (état applicatif + persistance localStorage)
   Monnaie fictive : Oddix (Ox). Aucune valeur réelle, aucun dépôt/retrait.
   Tous les matchs et toutes les cotes sont créés manuellement par l'admin.
   ========================================================================== */

const LS_KEY = 'pronostix_state_v2';
const CURRENCY_NAME = 'Oddix';
const CURRENCY_SYMBOL = 'Ox';

const Store = (function () {
  let state = null;

  function defaultState() {
    return {
      users: JSON.parse(JSON.stringify(SEED_USERS)),
      matches: JSON.parse(JSON.stringify(SEED_MATCHES)),
      shopItems: JSON.parse(JSON.stringify(SEED_SHOP_ITEMS)),
      dailyBonus: JSON.parse(JSON.stringify(SEED_DAILY_BONUS)),
      bets: JSON.parse(JSON.stringify(SEED_BETS)),
      announcements: JSON.parse(JSON.stringify(ANNOUNCEMENTS_SEED)),
      notifications: [
        { id: 'n1', userId: 'u-demo', text: 'AlexPronos a accepté ta demande d\'ami.', read: false, date: '2026-07-10T10:00:00' },
        { id: 'n2', userId: 'u-demo', text: 'NoahTips souhaite devenir ton ami.', read: false, date: '2026-07-14T10:00:00' },
      ],
      adminLog: [],
      sessionUserId: null,
      nextIds: { match: 1, market: 1, bet: 100, shop: 13, user: 100, log: 1, notif: 100 },
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        state = JSON.parse(raw);
      } else {
        state = defaultState();
        persist();
      }
    } catch (e) {
      console.error('Erreur de chargement, réinitialisation.', e);
      state = defaultState();
      persist();
    }
    return state;
  }

  function persist() {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  }

  function reset() {
    state = defaultState();
    persist();
  }

  function get() {
    return state;
  }

  function currentUser() {
    if (!state.sessionUserId) return null;
    return state.users.find(u => u.id === state.sessionUserId) || null;
  }

  function login(identifier, password) {
    const u = state.users.find(
      x => (x.username.toLowerCase() === identifier.toLowerCase() || x.email.toLowerCase() === identifier.toLowerCase())
        && x.password === password
    );
    if (!u) return { ok: false, error: 'Identifiants incorrects.' };
    state.sessionUserId = u.id;
    persist();
    return { ok: true, user: u };
  }

  function logout() {
    state.sessionUserId = null;
    persist();
  }

  function register({ username, email, password }) {
    if (!username || !email || !password) return { ok: false, error: 'Tous les champs sont requis.' };
    if (state.users.some(u => u.username.toLowerCase() === username.toLowerCase())) {
      return { ok: false, error: 'Ce pseudo est déjà utilisé.' };
    }
    if (state.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'Cet email est déjà utilisé.' };
    }
    const id = 'u-' + (state.nextIds.user++);
    const user = {
      id, username, email, password, avatar: '🙂', level: 1, xp: 0, balance: 1000,
      createdAt: new Date().toISOString(), inventory: [], equippedFrame: null, equippedTheme: null,
      streak: 0, lastBonusClaim: null, isAdmin: false, friends: [], friendRequests: [],
    };
    state.users.push(user);
    state.sessionUserId = id;
    persist();
    return { ok: true, user };
  }

  // ---------- Bonus quotidien ----------
  function canClaimBonus(user) {
    if (!user.lastBonusClaim) return true;
    const last = new Date(user.lastBonusClaim);
    const now = new Date();
    return now.toDateString() !== last.toDateString();
  }

  function nextBonusIn(user) {
    if (!user.lastBonusClaim) return 0;
    const last = new Date(user.lastBonusClaim);
    const next = new Date(last);
    next.setDate(next.getDate() + 1);
    next.setHours(0, 0, 0, 0);
    return Math.max(0, next.getTime() - Date.now());
  }

  function claimBonus(userId) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return { ok: false, error: 'Utilisateur introuvable.' };
    if (!canClaimBonus(user)) return { ok: false, error: 'Bonus déjà réclamé aujourd\'hui.' };

    const last = user.lastBonusClaim ? new Date(user.lastBonusClaim) : null;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isConsecutive = last && last.toDateString() === yesterday.toDateString();
    user.streak = isConsecutive ? Math.min(user.streak + 1, 7) : 1;

    const schedule = state.dailyBonus[(user.streak - 1) % state.dailyBonus.length];
    const gain = Math.round(schedule.amount * schedule.multiplier);
    user.balance += gain;
    user.lastBonusClaim = new Date().toISOString();
    persist();
    return { ok: true, gain, streak: user.streak };
  }

  // ---------- Paris ----------
  function placeBet(userId, matchId, marketId, optionKey, stake) {
    const user = state.users.find(u => u.id === userId);
    const match = state.matches.find(m => m.id === matchId);
    if (!user || !match) return { ok: false, error: 'Données invalides.' };
    if (match.status === 'finished') return { ok: false, error: 'Ce match est terminé.' };
    const market = match.markets.find(mk => mk.id === marketId);
    if (!market) return { ok: false, error: 'Cote introuvable.' };
    const option = market.options.find(o => o.key === optionKey);
    if (!option) return { ok: false, error: 'Option introuvable.' };
    stake = Math.round(Number(stake));
    if (!stake || stake <= 0) return { ok: false, error: 'Mise invalide.' };
    if (stake > user.balance) return { ok: false, error: 'Solde ' + CURRENCY_NAME + ' insuffisant.' };

    user.balance -= stake;
    const bet = {
      id: 'bet-' + (state.nextIds.bet++), userId, matchId, marketId, optionKey,
      label: `${market.label} — ${option.label}`, odds: option.odds, stake,
      status: 'pending', placedAt: new Date().toISOString(), settledAt: null,
    };
    state.bets.unshift(bet);
    persist();
    return { ok: true, bet };
  }

  function userBets(userId) {
    return state.bets.filter(b => b.userId === userId).sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
  }

  // Admin: régler un pari (gagné / perdu) — recalcule le solde
  function settleBet(betId, status) {
    const bet = state.bets.find(b => b.id === betId);
    if (!bet) return { ok: false, error: 'Pari introuvable.' };
    if (bet.status !== 'pending') return { ok: false, error: 'Pari déjà réglé.' };
    bet.status = status;
    bet.settledAt = new Date().toISOString();
    if (status === 'won') {
      const user = state.users.find(u => u.id === bet.userId);
      if (user) user.balance += Math.round(bet.stake * bet.odds);
    }
    persist();
    return { ok: true, bet };
  }

  // ---------- Amis ----------
  function sendFriendRequest(fromId, toUsername) {
    const to = state.users.find(u => u.username.toLowerCase() === toUsername.toLowerCase());
    if (!to) return { ok: false, error: 'Utilisateur introuvable.' };
    if (to.id === fromId) return { ok: false, error: 'Impossible de s\'ajouter soi-même.' };
    const from = state.users.find(u => u.id === fromId);
    if (from.friends.includes(to.id)) return { ok: false, error: 'Déjà amis.' };
    if (to.friendRequests.includes(fromId)) return { ok: false, error: 'Demande déjà envoyée.' };
    to.friendRequests.push(fromId);
    addNotification(to.id, `${from.username} souhaite devenir ton ami.`);
    persist();
    return { ok: true };
  }

  function respondFriendRequest(userId, requesterId, accept) {
    const user = state.users.find(u => u.id === userId);
    const requester = state.users.find(u => u.id === requesterId);
    if (!user || !requester) return { ok: false, error: 'Utilisateur introuvable.' };
    user.friendRequests = user.friendRequests.filter(id => id !== requesterId);
    if (accept) {
      if (!user.friends.includes(requesterId)) user.friends.push(requesterId);
      if (!requester.friends.includes(userId)) requester.friends.push(userId);
      addNotification(requester.id, `${user.username} a accepté ta demande d'ami.`);
    }
    persist();
    return { ok: true };
  }

  function removeFriend(userId, friendId) {
    const user = state.users.find(u => u.id === userId);
    const friend = state.users.find(u => u.id === friendId);
    if (user) user.friends = user.friends.filter(id => id !== friendId);
    if (friend) friend.friends = friend.friends.filter(id => id !== userId);
    persist();
    return { ok: true };
  }

  function blockUser(userId, targetId) {
    const user = state.users.find(u => u.id === userId);
    if (!user.blocked) user.blocked = [];
    if (!user.blocked.includes(targetId)) user.blocked.push(targetId);
    user.friends = user.friends.filter(id => id !== targetId);
    persist();
    return { ok: true };
  }

  function addNotification(userId, text) {
    state.notifications.unshift({ id: 'notif-' + (state.nextIds.notif++), userId, text, read: false, date: new Date().toISOString() });
  }

  function userNotifications(userId) {
    return state.notifications.filter(n => n.userId === userId).sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function markNotificationsRead(userId) {
    state.notifications.forEach(n => { if (n.userId === userId) n.read = true; });
    persist();
  }

  // ---------- Boutique ----------
  function buyItem(userId, itemId) {
    const user = state.users.find(u => u.id === userId);
    const item = state.shopItems.find(i => i.id === itemId);
    if (!user || !item) return { ok: false, error: 'Objet introuvable.' };
    if (user.inventory.includes(itemId)) return { ok: false, error: 'Déjà possédé.' };
    if (user.balance < item.price) return { ok: false, error: 'Solde ' + CURRENCY_NAME + ' insuffisant.' };
    user.balance -= item.price;
    user.inventory.push(itemId);
    persist();
    return { ok: true };
  }

  function equipItem(userId, itemId) {
    const user = state.users.find(u => u.id === userId);
    const item = state.shopItems.find(i => i.id === itemId);
    if (!user || !item || !user.inventory.includes(itemId)) return { ok: false, error: 'Objet non possédé.' };
    if (item.type === 'frame') user.equippedFrame = itemId;
    if (item.type === 'theme') user.equippedTheme = itemId;
    persist();
    return { ok: true };
  }

  // ---------- Admin: matchs ----------
  function addAdminLog(action) {
    state.adminLog.unshift({ id: 'log-' + (state.nextIds.log++), actor: 'Admin', action, date: new Date().toISOString() });
  }

  // data: { competition, stage, home, away, kickoff, status, featured }
  function adminCreateMatch(data) {
    const id = 'match-' + (state.nextIds.match++);
    const match = {
      id,
      competition: (data.competition || '').trim(),
      stage: (data.stage || '').trim(),
      home: (data.home || '').trim(),
      away: (data.away || '').trim(),
      kickoff: data.kickoff,
      status: data.status || 'upcoming',
      featured: !!data.featured,
      scoreHome: data.status === 'live' || data.status === 'finished' ? Number(data.scoreHome) || 0 : null,
      scoreAway: data.status === 'live' || data.status === 'finished' ? Number(data.scoreAway) || 0 : null,
      minute: data.status === 'live' ? Number(data.minute) || 1 : null,
      markets: [],
    };
    state.matches.push(match);
    addAdminLog(`Création du match "${match.home} vs ${match.away}"`);
    persist();
    return { ok: true, match };
  }

  function adminUpdateMatch(matchId, data) {
    const match = state.matches.find(m => m.id === matchId);
    if (!match) return { ok: false, error: 'Match introuvable.' };
    Object.assign(match, data);
    addAdminLog(`Modification du match "${match.home} vs ${match.away}"`);
    persist();
    return { ok: true, match };
  }

  function adminDeleteMatch(matchId) {
    const match = state.matches.find(m => m.id === matchId);
    state.matches = state.matches.filter(m => m.id !== matchId);
    if (match) addAdminLog(`Suppression du match "${match.home} vs ${match.away}"`);
    persist();
    return { ok: true };
  }

  // Créer un nouveau marché de cotes sur un match, à partir d'un type prédéfini
  // qui fixe le NOMBRE d'options (oui/non, oui/nul/non, oui seul). Chaque
  // option peut être librement renommée par l'admin (ex: "Argentine" plutôt
  // que "Oui") via labelsByKey ; oddsByKey porte les cotes saisies.
  function adminAddMarket(matchId, { typeId, label, oddsByKey, labelsByKey = {} }) {
    const match = state.matches.find(m => m.id === matchId);
    if (!match) return { ok: false, error: 'Match introuvable.' };
    const typeDef = oddsTypeDef(typeId);
    const options = typeDef.options.map(o => ({
      key: o.key,
      label: (labelsByKey[o.key] && labelsByKey[o.key].trim()) || o.label,
      odds: Number(oddsByKey[o.key]),
    }));
    if (options.some(o => !o.odds || o.odds < 1.01)) {
      return { ok: false, error: 'Merci de renseigner une cote valide (≥ 1.01) pour chaque option.' };
    }
    const id = 'market-' + (state.nextIds.market++);
    match.markets.push({ id, typeId, label: label.trim(), options });
    addAdminLog(`Nouvelle cote "${label.trim()}" ajoutée sur "${match.home} vs ${match.away}"`);
    persist();
    return { ok: true };
  }

  function adminUpdateOptionLabel(matchId, marketId, optionKey, newLabel) {
    const match = state.matches.find(m => m.id === matchId);
    const market = match && match.markets.find(mk => mk.id === marketId);
    const option = market && market.options.find(o => o.key === optionKey);
    if (!option) return { ok: false, error: 'Option introuvable.' };
    const clean = (newLabel || '').trim();
    if (!clean) return { ok: false, error: 'Le nom de l\'option ne peut pas être vide.' };
    option.label = clean;
    addAdminLog(`Option renommée sur "${market.label}" → "${clean}"`);
    persist();
    return { ok: true };
  }

  function adminUpdateOdds(matchId, marketId, optionKey, newOdds) {
    const match = state.matches.find(m => m.id === matchId);
    const market = match && match.markets.find(mk => mk.id === marketId);
    const option = market && market.options.find(o => o.key === optionKey);
    if (!option) return { ok: false, error: 'Option introuvable.' };
    option.odds = Number(newOdds);
    addAdminLog(`Cote modifiée : "${market.label}" (${option.label}) → ${newOdds}`);
    persist();
    return { ok: true };
  }

  function adminDeleteMarket(matchId, marketId) {
    const match = state.matches.find(m => m.id === matchId);
    if (!match) return { ok: false, error: 'Match introuvable.' };
    const market = match.markets.find(mk => mk.id === marketId);
    match.markets = match.markets.filter(mk => mk.id !== marketId);
    if (market) addAdminLog(`Suppression de la cote "${market.label}"`);
    persist();
    return { ok: true };
  }

  function adminSetUserBalance(userId, amount) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return { ok: false, error: 'Utilisateur introuvable.' };
    user.balance = Math.max(0, Math.round(Number(amount)));
    addAdminLog(`Solde de ${user.username} ajusté à ${user.balance} ${CURRENCY_SYMBOL}`);
    persist();
    return { ok: true };
  }

  function adminToggleUserActive(userId) {
    const user = state.users.find(u => u.id === userId);
    if (!user) return { ok: false, error: 'Utilisateur introuvable.' };
    user.suspended = !user.suspended;
    addAdminLog(`${user.suspended ? 'Suspension' : 'Réactivation'} du compte ${user.username}`);
    persist();
    return { ok: true };
  }

  function adminAddShopItem(item) {
    const id = 'sh' + String(state.nextIds.shop++).padStart(2, '0');
    state.shopItems.push({ id, ...item });
    addAdminLog(`Ajout de l'objet boutique "${item.name}"`);
    persist();
    return { ok: true };
  }

  function adminDeleteShopItem(itemId) {
    state.shopItems = state.shopItems.filter(i => i.id !== itemId);
    addAdminLog(`Suppression de l'objet boutique ${itemId}`);
    persist();
    return { ok: true };
  }

  function adminUpdateDailyBonus(day, data) {
    const entry = state.dailyBonus.find(d => d.day === day);
    if (!entry) return { ok: false, error: 'Jour introuvable.' };
    Object.assign(entry, data);
    addAdminLog(`Mise à jour du bonus jour ${day}`);
    persist();
    return { ok: true };
  }

  function adminAddAnnouncement(title, body) {
    state.announcements.unshift({ id: 'a-' + Date.now(), title, body, date: new Date().toISOString() });
    addAdminLog(`Publication de l'annonce "${title}"`);
    persist();
    return { ok: true };
  }

  function adminDeleteAnnouncement(id) {
    state.announcements = state.announcements.filter(a => a.id !== id);
    persist();
    return { ok: true };
  }

  return {
    load, persist, reset, get, currentUser, login, logout, register,
    canClaimBonus, nextBonusIn, claimBonus,
    placeBet, userBets, settleBet,
    sendFriendRequest, respondFriendRequest, removeFriend, blockUser,
    addNotification, userNotifications, markNotificationsRead,
    buyItem, equipItem,
    adminCreateMatch, adminUpdateMatch, adminDeleteMatch,
    adminAddMarket, adminUpdateOdds, adminUpdateOptionLabel, adminDeleteMarket,
    adminSetUserBalance, adminToggleUserActive, adminAddShopItem, adminDeleteShopItem,
    adminUpdateDailyBonus, adminAddAnnouncement, adminDeleteAnnouncement,
  };
})();
