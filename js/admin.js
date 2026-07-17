/* ==========================================================================
   PRONOSTIX — Interface Administration
   Seul l'admin crée des matchs (équipes en texte libre) et des cotes
   (choix d'un type prédéfini + libellé libre + valeurs de cote).
   ========================================================================== */

const Admin = (function () {
  const { fmtOx, fmtDate } = UI;
  let section = 'matchs';

  function guard() {
    const user = Store.currentUser();
    return user && user.isAdmin;
  }

  function render(el) {
    if (!guard()) {
      el.innerHTML = `
        <section class="section center" style="padding:60px 0;">
          <div style="font-size:40px;">🔒</div>
          <h2 class="mt-8">Accès réservé</h2>
          <p class="muted">Connecte-toi avec un compte administrateur pour accéder au dashboard.</p>
          <button class="btn btn-primary mt-16" data-route="auth">Se connecter</button>
        </section>`;
      return;
    }
    const sections = [
      ['matchs', '⚽ Matchs & cotes'],
      ['utilisateurs', '👤 Utilisateurs'],
      ['boutique', '🛍️ Boutique'],
      ['bonus', '🎁 Bonus quotidien'],
      ['annonces', '📢 Annonces'],
      ['journal', '📝 Journal d\'audit'],
    ];
    el.innerHTML = `
      <section class="section">
        <div class="eyebrow">Administration</div>
        <h2 class="section__title" style="margin-bottom:14px;">Dashboard admin</h2>
        <div class="admin-shell">
          <div class="admin-nav">
            ${sections.map(([id, label]) => `<button class="${section===id?'active':''}" data-asec="${id}">${label}</button>`).join('')}
          </div>
          <div id="adminBody"></div>
        </div>
      </section>
    `;
    el.querySelectorAll('[data-asec]').forEach(b => b.addEventListener('click', () => { section = b.dataset.asec; render(el); }));
    renderSection(el);
  }

  function renderSection(el) {
    const body = document.getElementById('adminBody');
    if (section === 'matchs') return renderMatches(body, el);
    if (section === 'utilisateurs') return renderUsers(body, el);
    if (section === 'boutique') return renderShop(body, el);
    if (section === 'bonus') return renderBonus(body, el);
    if (section === 'annonces') return renderAnnouncements(body, el);
    if (section === 'journal') return renderLog(body);
  }

  // ---------- Matchs ----------
  function renderMatches(body, el) {
    const state = Store.get();
    body.innerHTML = `
      <div class="flex" style="justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div class="muted small">${state.matches.length} match${state.matches.length > 1 ? 's' : ''} créé${state.matches.length > 1 ? 's' : ''}</div>
        <button class="btn btn-primary btn-sm" id="newMatchBtn">+ Nouveau match</button>
      </div>
      ${state.matches.length ? `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Match</th><th>Compétition</th><th>Statut</th><th>Coup d'envoi</th><th>Cotes</th><th></th></tr></thead>
          <tbody>
            ${state.matches.map(m => `
              <tr>
                <td>${m.home} vs ${m.away}</td>
                <td>${m.competition || '—'}${m.stage ? ` <span class="muted small">• ${m.stage}</span>` : ''}</td>
                <td><span class="pill-inline">${m.status}${m.featured ? ' · vedette' : ''}</span></td>
                <td>${fmtDate(m.kickoff)}</td>
                <td>${m.markets.length}</td>
                <td class="flex gap-8">
                  <button class="btn btn-secondary btn-sm" data-edit-match="${m.id}">Gérer</button>
                  <button class="btn btn-ghost btn-sm" data-del-match="${m.id}">Suppr.</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>` : `<div class="empty"><div class="ic">⚽</div>Aucun match créé. Clique sur "+ Nouveau match" pour commencer.</div>`}
    `;
    document.getElementById('newMatchBtn').addEventListener('click', () => openMatchForm(el));
    body.querySelectorAll('[data-edit-match]').forEach(b => b.addEventListener('click', () => openMatchManage(b.dataset.editMatch, el)));
    body.querySelectorAll('[data-del-match]').forEach(b => b.addEventListener('click', () => {
      if (confirm('Supprimer ce match ?')) { Store.adminDeleteMatch(b.dataset.delMatch); renderSection(el); }
    }));
  }

  function openMatchForm(el) {
    UI.openModal(`
      <div class="modal__head"><h3>Nouveau match</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
      <div id="mfError"></div>
      <div class="field"><label>Compétition</label><input id="mfComp" placeholder="Ex : Coupe du Monde 2026"></div>
      <div class="field"><label>Phase / étape (optionnel)</label><input id="mfStage" placeholder="Ex : Finale, Demi-finale, Journée 12"></div>
      <div class="field-row">
        <div class="field"><label>Équipe domicile</label><input id="mfHome" placeholder="Ex : Angleterre"></div>
        <div class="field"><label>Équipe extérieur</label><input id="mfAway" placeholder="Ex : Argentine"></div>
      </div>
      <div class="field"><label>Date et heure du coup d'envoi</label><input type="datetime-local" id="mfKickoff"></div>
      <div class="field"><label>Statut</label>
        <select id="mfStatus"><option value="upcoming">À venir</option><option value="live">En direct</option><option value="finished">Terminé</option></select>
      </div>
      <div class="field flex gap-8" style="align-items:center;"><input type="checkbox" id="mfFeatured" style="width:auto;"> <label style="margin:0;" for="mfFeatured">Mettre en tête d'affiche sur l'accueil</label></div>
      <button class="btn btn-primary btn-block" id="mfSubmit">Créer le match</button>
    `);
    document.getElementById('mfSubmit').addEventListener('click', () => {
      const home = document.getElementById('mfHome').value.trim(), away = document.getElementById('mfAway').value.trim();
      const errBox = document.getElementById('mfError');
      if (!home || !away) { errBox.innerHTML = `<div class="form-error">Merci de renseigner les deux équipes.</div>`; return; }
      if (home.toLowerCase() === away.toLowerCase()) { errBox.innerHTML = `<div class="form-error">Les deux équipes doivent être différentes.</div>`; return; }
      const kickoff = document.getElementById('mfKickoff').value;
      if (!kickoff) { errBox.innerHTML = `<div class="form-error">Merci de renseigner une date.</div>`; return; }
      Store.adminCreateMatch({
        competition: document.getElementById('mfComp').value.trim(),
        stage: document.getElementById('mfStage').value.trim(), home, away,
        kickoff, status: document.getElementById('mfStatus').value, featured: document.getElementById('mfFeatured').checked,
      });
      UI.toast('Match créé.'); UI.closeModal(); renderSection(el);
    });
  }

  function openMatchManage(matchId, el) {
    const m = Store.get().matches.find(x => x.id === matchId);
    if (!m) return;
    UI.openModal(`
      <div class="modal__head"><h3>${m.home} vs ${m.away}</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
      <div class="field-row">
        <div class="field"><label>Compétition</label><input id="mmComp" value="${m.competition || ''}"></div>
        <div class="field"><label>Phase / étape</label><input id="mmStage" value="${m.stage || ''}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Statut</label>
          <select id="mmStatus">
            <option value="upcoming" ${m.status==='upcoming'?'selected':''}>À venir</option>
            <option value="live" ${m.status==='live'?'selected':''}>En direct</option>
            <option value="finished" ${m.status==='finished'?'selected':''}>Terminé</option>
          </select>
        </div>
        <div class="field flex gap-8" style="align-items:center;padding-top:24px;">
          <input type="checkbox" id="mmFeatured" style="width:auto;" ${m.featured ? 'checked' : ''}>
          <label style="margin:0;" for="mmFeatured">Tête d'affiche</label>
        </div>
      </div>
      ${(m.status === 'live' || m.status === 'finished') ? `
      <div class="field-row">
        <div class="field"><label>Score ${m.home}</label><input type="number" id="mmScoreHome" value="${m.scoreHome ?? 0}"></div>
        <div class="field"><label>Score ${m.away}</label><input type="number" id="mmScoreAway" value="${m.scoreAway ?? 0}"></div>
      </div>` : ''}
      ${m.status === 'live' ? `<div class="field"><label>Minute</label><input type="number" id="mmMinute" value="${m.minute ?? 1}"></div>` : ''}
      <button class="btn btn-secondary btn-block" id="mmSaveStatus">Mettre à jour le match</button>

      <div class="mt-16" style="font-weight:800;">Cotes disponibles</div>
      <div id="mmEvents"></div>
      <button class="btn btn-primary btn-block mt-8" id="mmAddEvent">+ Créer une nouvelle cote</button>
    `);
    document.getElementById('mmSaveStatus').addEventListener('click', () => {
      const data = {
        status: document.getElementById('mmStatus').value, featured: document.getElementById('mmFeatured').checked,
        competition: document.getElementById('mmComp').value.trim(), stage: document.getElementById('mmStage').value.trim(),
      };
      const sh = document.getElementById('mmScoreHome'); if (sh) data.scoreHome = Number(sh.value);
      const sa = document.getElementById('mmScoreAway'); if (sa) data.scoreAway = Number(sa.value);
      const mi = document.getElementById('mmMinute'); if (mi) data.minute = Number(mi.value);
      Store.adminUpdateMatch(matchId, data);
      UI.toast('Match mis à jour.'); openMatchManage(matchId, el);
    });
    document.getElementById('mmAddEvent').addEventListener('click', () => openMarketForm(matchId, el));
    renderMarkets();

    function renderMarkets() {
      const wrap = document.getElementById('mmEvents');
      wrap.innerHTML = m.markets.map(mk => `
        <div class="card" style="margin-top:10px;">
          <div class="flex" style="justify-content:space-between;">
            <div>
              <b class="small">${mk.label}</b>
              <div class="muted small">${oddsTypeDef(mk.typeId).label}</div>
            </div>
            <span class="betslip__remove" data-del-market="${mk.id}">Supprimer</span>
          </div>
          ${mk.options.map(o => `
            <div class="flex gap-8" style="align-items:center;margin-top:8px;">
              <input type="text" value="${o.label}" style="flex:1;" class="stake-input" placeholder="Nom de l'option" data-label-match="${matchId}" data-label-market="${mk.id}" data-label-key="${o.key}">
              <input type="number" step="0.01" min="1.01" value="${o.odds}" style="width:80px;" class="stake-input" data-odds-match="${matchId}" data-odds-market="${mk.id}" data-odds-key="${o.key}">
            </div>`).join('')}
        </div>
      `).join('') || `<div class="muted small mt-8">Aucune cote pour ce match. Clique sur "+ Créer une nouvelle cote".</div>`;
      wrap.querySelectorAll('[data-odds-key]').forEach(inp => inp.addEventListener('change', () => {
        Store.adminUpdateOdds(inp.dataset.oddsMatch, inp.dataset.oddsMarket, inp.dataset.oddsKey, inp.value);
        UI.toast('Cote mise à jour.');
      }));
      wrap.querySelectorAll('[data-label-key]').forEach(inp => inp.addEventListener('change', () => {
        const res = Store.adminUpdateOptionLabel(inp.dataset.labelMatch, inp.dataset.labelMarket, inp.dataset.labelKey, inp.value);
        if (!res.ok) { UI.toast(res.error, 'error'); return; }
        UI.toast('Option renommée.');
      }));
      wrap.querySelectorAll('[data-del-market]').forEach(b => b.addEventListener('click', () => {
        Store.adminDeleteMarket(matchId, b.dataset.delMarket); openMatchManage(matchId, el);
      }));
    }
  }

  // Formulaire "Créer une nouvelle cote" : l'admin choisit un type prédéfini
  // (Oui/Non, Oui/Nul/Non, Oui seul) qui fixe le NOMBRE d'options, puis
  // personnalise librement le libellé de chaque option (ex: "Argentine",
  // "Nul", "Espagne" plutôt que "Oui"/"Nul"/"Non") ainsi que les cotes.
  function openMarketForm(matchId, el) {
    UI.openModal(`
      <div class="modal__head"><h3>Créer une nouvelle cote</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
      <div id="efError"></div>
      <div class="field"><label>Type de cote</label>
        <select id="efType">${ODDS_TYPES.map(t => `<option value="${t.id}">${t.label}</option>`).join('')}</select>
        <div class="muted small mt-8">Le type fixe le nombre d'options ; tu peux renommer chaque option ci-dessous.</div>
      </div>
      <div class="field"><label>Libellé du pari</label><input id="efLabel" placeholder="Ex : Qui gagne ?"></div>
      <div id="efOddsFields"></div>
      <button class="btn btn-primary btn-block" id="efSubmit">Ajouter la cote</button>
    `);
    const typeSelect = document.getElementById('efType');
    const renderOddsFields = () => {
      const typeDef = oddsTypeDef(typeSelect.value);
      document.getElementById('efOddsFields').innerHTML = `
        <div class="field"><label>Option${typeDef.options.length > 1 ? 's' : ''} et cote${typeDef.options.length > 1 ? 's' : ''}</label>
          <div class="field-row" style="grid-template-columns:repeat(${typeDef.options.length},1fr);">
            ${typeDef.options.map(o => `
              <div>
                <input type="text" value="${o.label}" placeholder="Nom de l'option" data-label-input="${o.key}" style="margin-bottom:6px;">
                <input type="number" step="0.01" min="1.01" placeholder="Ex : 1.85" data-odds-input="${o.key}">
              </div>`).join('')}
          </div>
        </div>`;
    };
    typeSelect.addEventListener('change', renderOddsFields);
    renderOddsFields();

    document.getElementById('efSubmit').addEventListener('click', () => {
      const label = document.getElementById('efLabel').value.trim();
      const errBox = document.getElementById('efError');
      if (!label) { errBox.innerHTML = `<div class="form-error">Merci de saisir un libellé.</div>`; return; }
      const oddsByKey = {};
      document.querySelectorAll('[data-odds-input]').forEach(inp => { oddsByKey[inp.dataset.oddsInput] = inp.value; });
      const labelsByKey = {};
      document.querySelectorAll('[data-label-input]').forEach(inp => { labelsByKey[inp.dataset.labelInput] = inp.value; });
      const res = Store.adminAddMarket(matchId, { typeId: typeSelect.value, label, oddsByKey, labelsByKey });
      if (!res.ok) { errBox.innerHTML = `<div class="form-error">${res.error}</div>`; return; }
      UI.toast('Cote ajoutée.'); openMatchManage(matchId, el);
    });
  }


  // ---------- Utilisateurs ----------
  function renderUsers(body, el) {
    const state = Store.get();
    body.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Pseudo</th><th>Email</th><th>Solde</th><th>Niveau</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            ${state.users.filter(u => !u.isAdmin).map(u => `
              <tr>
                <td>${u.avatar} ${u.username}</td>
                <td class="muted small">${u.email}</td>
                <td>${fmtOx(u.balance)}</td>
                <td>${u.level}</td>
                <td><span class="pill-inline">${u.suspended ? 'Suspendu' : 'Actif'}</span></td>
                <td class="flex gap-8">
                  <button class="btn btn-secondary btn-sm" data-edit-balance="${u.id}">Solde</button>
                  <button class="btn btn-ghost btn-sm" data-toggle-user="${u.id}">${u.suspended ? 'Réactiver' : 'Suspendre'}</button>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
    body.querySelectorAll('[data-edit-balance]').forEach(b => b.addEventListener('click', () => {
      const u = state.users.find(x => x.id === b.dataset.editBalance);
      UI.openModal(`
        <div class="modal__head"><h3>Ajuster le solde — ${u.username}</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
        <div class="field"><label>Nouveau solde (${CURRENCY_SYMBOL})</label><input type="number" id="balInput" value="${u.balance}"></div>
        <button class="btn btn-primary btn-block" id="balSubmit">Enregistrer</button>
      `);
      document.getElementById('balSubmit').addEventListener('click', () => {
        Store.adminSetUserBalance(u.id, document.getElementById('balInput').value);
        UI.toast('Solde mis à jour.'); UI.closeModal(); renderSection(el);
      });
    }));
    body.querySelectorAll('[data-toggle-user]').forEach(b => b.addEventListener('click', () => {
      Store.adminToggleUserActive(b.dataset.toggleUser); renderSection(el);
    }));
  }

  // ---------- Boutique ----------
  function renderShop(body, el) {
    const state = Store.get();
    body.innerHTML = `
      <div class="flex" style="justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div class="muted small">${state.shopItems.length} objets</div>
        <button class="btn btn-primary btn-sm" id="newItemBtn">+ Nouvel objet</button>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Objet</th><th>Type</th><th>Rareté</th><th>Prix</th><th></th></tr></thead>
          <tbody>
            ${state.shopItems.map(i => `
              <tr>
                <td>${i.icon} ${i.name}</td><td>${i.type}</td><td>${i.rarity}</td><td>${fmtOx(i.price)}</td>
                <td><button class="btn btn-ghost btn-sm" data-del-item="${i.id}">Suppr.</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
    document.getElementById('newItemBtn').addEventListener('click', () => {
      UI.openModal(`
        <div class="modal__head"><h3>Nouvel objet boutique</h3><button class="modal__close" onclick="UI.closeModal()">✕</button></div>
        <div id="siError"></div>
        <div class="field"><label>Nom</label><input id="siName"></div>
        <div class="field-row">
          <div class="field"><label>Type</label><select id="siType"><option value="frame">Cadre</option><option value="avatar">Avatar</option><option value="theme">Thème</option><option value="badge">Badge</option><option value="animation">Animation</option></select></div>
          <div class="field"><label>Rareté</label><select id="siRarity"><option value="commun">Commun</option><option value="rare">Rare</option><option value="légendaire">Légendaire</option></select></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Prix (${CURRENCY_SYMBOL})</label><input type="number" id="siPrice" value="500"></div>
          <div class="field"><label>Icône (emoji)</label><input id="siIcon" value="✨"></div>
        </div>
        <button class="btn btn-primary btn-block" id="siSubmit">Ajouter</button>
      `);
      document.getElementById('siSubmit').addEventListener('click', () => {
        const name = document.getElementById('siName').value.trim();
        if (!name) { document.getElementById('siError').innerHTML = `<div class="form-error">Le nom est requis.</div>`; return; }
        Store.adminAddShopItem({
          name, type: document.getElementById('siType').value, rarity: document.getElementById('siRarity').value,
          price: parseInt(document.getElementById('siPrice').value) || 0, icon: document.getElementById('siIcon').value || '✨',
        });
        UI.toast('Objet ajouté.'); UI.closeModal(); renderSection(el);
      });
    });
    body.querySelectorAll('[data-del-item]').forEach(b => b.addEventListener('click', () => { Store.adminDeleteShopItem(b.dataset.delItem); renderSection(el); }));
  }

  // ---------- Bonus quotidien ----------
  function renderBonus(body, el) {
    const state = Store.get();
    body.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr><th>Jour</th><th>Montant de base</th><th>Multiplicateur</th><th></th></tr></thead>
          <tbody>
            ${state.dailyBonus.map(d => `
              <tr>
                <td>Jour ${d.day}</td>
                <td><input type="number" class="stake-input" style="width:100px;" value="${d.amount}" data-bonus-day="${d.day}" data-field="amount"></td>
                <td><input type="number" step="0.1" class="stake-input" style="width:80px;" value="${d.multiplier}" data-bonus-day="${d.day}" data-field="multiplier"></td>
                <td><button class="btn btn-secondary btn-sm" data-save-bonus="${d.day}">Sauver</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    `;
    body.querySelectorAll('[data-save-bonus]').forEach(b => b.addEventListener('click', () => {
      const day = parseInt(b.dataset.saveBonus);
      const amount = body.querySelector(`[data-bonus-day="${day}"][data-field="amount"]`).value;
      const multiplier = body.querySelector(`[data-bonus-day="${day}"][data-field="multiplier"]`).value;
      Store.adminUpdateDailyBonus(day, { amount: parseInt(amount), multiplier: parseFloat(multiplier) });
      UI.toast('Bonus mis à jour.');
    }));
  }

  // ---------- Annonces ----------
  function renderAnnouncements(body, el) {
    const state = Store.get();
    body.innerHTML = `
      <div class="field"><label>Titre</label><input id="anTitle"></div>
      <div class="field"><label>Message</label><textarea id="anBody"></textarea></div>
      <button class="btn btn-primary" id="anSubmit">Publier l'annonce</button>
      <div class="mt-16">
        ${state.announcements.map(a => `
          <div class="card">
            <div class="flex" style="justify-content:space-between;">
              <b>${a.title}</b><span class="betslip__remove" data-del-ann="${a.id}">Supprimer</span>
            </div>
            <p class="muted small">${a.body}</p>
            <div class="muted small">${fmtDate(a.date)}</div>
          </div>`).join('')}
      </div>
    `;
    document.getElementById('anSubmit').addEventListener('click', () => {
      const title = document.getElementById('anTitle').value.trim();
      const text = document.getElementById('anBody').value.trim();
      if (!title || !text) return;
      Store.adminAddAnnouncement(title, text);
      UI.toast('Annonce publiée.'); renderSection(el);
    });
    body.querySelectorAll('[data-del-ann]').forEach(b => b.addEventListener('click', () => { Store.adminDeleteAnnouncement(b.dataset.delAnn); renderSection(el); }));
  }

  // ---------- Journal ----------
  function renderLog(body) {
    const state = Store.get();
    body.innerHTML = `
      <div class="card">
        ${state.adminLog.length ? state.adminLog.map(l => `
          <div class="bet-row">
            <div><div class="small">${l.action}</div><div class="muted small">${fmtDate(l.date)}</div></div>
          </div>`).join('') : '<div class="empty">Aucune action enregistrée.</div>'}
      </div>
    `;
  }

  return { render };
})();
