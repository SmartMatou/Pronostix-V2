# Pronostix 🟨🔴

Application web fictive de pronostics sportifs — **100% simulation, sans argent réel**.
Aucun dépôt, aucun paiement, aucun retrait : uniquement une monnaie virtuelle appelée **Oddix (Ox)**.

## Lancer le projet en local

Aucune installation n'est requise (HTML/CSS/JS pur, aucune dépendance).

**Option 1 — ouvrir directement le fichier**
Double-clique sur `index.html` (ou ouvre-le avec ton navigateur). Certaines fonctions de stockage
peuvent nécessiter un serveur local selon le navigateur — voir option 2 si besoin.

**Option 2 — petit serveur local (recommandé)**
```bash
cd pronostix
python3 -m http.server 8080
# puis ouvre http://localhost:8080 dans ton navigateur
```
ou avec Node.js :
```bash
npx serve .
```

## Comptes de démonstration

| Pseudo       | Mot de passe | Rôle              |
|--------------|--------------|-------------------|
| JoueurDemo   | demo1234     | Joueur (compte principal, avec historique) |
| AlexPronos   | demo1234     | Joueur (ami)      |
| LinaBets     | demo1234     | Joueur (ami)      |
| NoahTips     | demo1234     | Joueur (demande d'ami en attente) |
| Admin        | admin1234    | Administrateur (dashboard) |

Tu peux aussi créer un nouveau compte depuis l'écran de connexion (1000 Ox offerts).

## Architecture des fichiers

```
pronostix/
├── index.html          # Coquille de l'application (header, ticker, nav, modales)
├── css/
│   └── style.css        # Design system complet (tokens, composants, responsive)
├── js/
│   ├── data.js           # Données de démonstration (matchs, équipes, boutique, bonus...)
│   ├── store.js           # État applicatif + persistance localStorage + logique métier
│   ├── ui.js               # Composants transverses : toasts, modales, nav, ticket de pari
│   ├── pages.js             # Rendu des pages joueur (accueil, matchs, compte, amis, boutique...)
│   ├── admin.js              # Dashboard d'administration complet
│   └── app.js                 # Routeur (hash-based) et bootstrap de l'application
└── README.md
```

### Pages disponibles
- **Accueil** (`#/home`) — matchs en vedette, live, bandeau de cotes défilant
- **Matchs** (`#/matches`) — liste filtrable par compétition / statut
- **Pari rapide** (`#/quickbet`) — mise en un clic sur la meilleure cote
- **Mon compte** (`#/account`) — profil, inventaire, historique des paris, paramètres
- **Amis** (`#/friends`) — liste, demandes, classement entre amis
- **Boutique** (`#/shop`) — cosmétiques fictifs (cadres, avatars, thèmes, badges, animations)
- **Bonus quotidien** (`#/bonus`) — série de connexion avec multiplicateur et compte à rebours
- **Admin** (`#/admin`) — gestion complète (matchs, cotes, utilisateurs, boutique, bonus, annonces, journal d'audit)
- **FAQ** (`#/faq`) et **Sécurité / mentions** (`#/legal`)

### Stockage des données
Tout est persistant via `localStorage` (clé `pronostix_state_v1`). Pour réinitialiser complètement
la démo, exécute dans la console du navigateur :
```js
localStorage.removeItem('pronostix_state_v1'); location.reload();
```

## Notes de conception

- Toutes les cotes et tous les matchs sont créés manuellement (aucune génération aléatoire).
- La monnaie **Oddix** n'a aucune valeur réelle, n'est pas convertible et ne peut pas être achetée.
- Le dashboard admin permet de modifier absolument toutes les données affichées côté joueur :
  matchs, marchés, cotes, statuts, soldes utilisateurs, objets boutique, paliers du bonus quotidien
  et annonces globales — avec un journal d'audit de chaque action.
