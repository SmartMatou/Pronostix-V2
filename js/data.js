/* ==========================================================================
   PRONOSTIX — Données de démonstration
   Aucun match, aucune équipe et aucune cote n'est pré-remplie : tout est
   créé manuellement par l'administrateur depuis le dashboard admin.
   ========================================================================== */

// Types de cotes que l'admin peut choisir en créant un nouveau marché.
// Chaque type définit les options (et donc les cases à parier) disponibles ;
// seule la cote numérique de chaque option est saisie par l'admin.
const ODDS_TYPES = [
  { id: 'oui_non', label: 'Oui / Non', options: [
    { key: 'oui', label: 'Oui' },
    { key: 'non', label: 'Non' },
  ]},
  { id: 'oui_nul_non', label: 'Oui / Nul / Non', options: [
    { key: 'oui', label: 'Oui' },
    { key: 'nul', label: 'Nul' },
    { key: 'non', label: 'Non' },
  ]},
  { id: 'oui_seul', label: 'Oui seul (cote unique)', options: [
    { key: 'oui', label: 'Oui' },
  ]},
];

function oddsTypeDef(id) {
  return ODDS_TYPES.find(t => t.id === id) || ODDS_TYPES[0];
}

// Aucun match de démo : la liste est vide tant que l'admin n'a rien créé.
const SEED_MATCHES = [];

// 12 objets boutique (cosmétiques fictifs, sans valeur réelle)
const SEED_SHOP_ITEMS = [
  { id: 'sh01', name: 'Cadre Néon Jaune', type: 'frame', price: 400, icon: '🟨', rarity: 'commun' },
  { id: 'sh02', name: 'Cadre Flamme', type: 'frame', price: 900, icon: '🔥', rarity: 'rare' },
  { id: 'sh03', name: 'Avatar Gardien', type: 'avatar', price: 600, icon: '🧤', rarity: 'commun' },
  { id: 'sh04', name: 'Avatar Capitaine', type: 'avatar', price: 1200, icon: '🎖️', rarity: 'rare' },
  { id: 'sh05', name: 'Avatar Légende', type: 'avatar', price: 2500, icon: '👑', rarity: 'légendaire' },
  { id: 'sh06', name: 'Thème Stade de Nuit', type: 'theme', price: 1500, icon: '🌙', rarity: 'rare' },
  { id: 'sh07', name: 'Thème Tribune en Feu', type: 'theme', price: 1800, icon: '🔴', rarity: 'rare' },
  { id: 'sh08', name: 'Badge Pronostiqueur', type: 'badge', price: 300, icon: '🥇', rarity: 'commun' },
  { id: 'sh09', name: 'Badge Série de 7', type: 'badge', price: 700, icon: '🔥', rarity: 'rare' },
  { id: 'sh10', name: 'Badge Précision', type: 'badge', price: 1000, icon: '🎯', rarity: 'rare' },
  { id: 'sh11', name: 'Animation Confettis', type: 'animation', price: 850, icon: '🎉', rarity: 'rare' },
  { id: 'sh12', name: 'Animation Feu d\'artifice', type: 'animation', price: 2000, icon: '🎆', rarity: 'légendaire' },
];

// 7 jours de bonus quotidien (multiplicateur de série)
const SEED_DAILY_BONUS = [
  { day: 1, amount: 100, multiplier: 1 },
  { day: 2, amount: 120, multiplier: 1 },
  { day: 3, amount: 150, multiplier: 1.1 },
  { day: 4, amount: 180, multiplier: 1.1 },
  { day: 5, amount: 220, multiplier: 1.2 },
  { day: 6, amount: 260, multiplier: 1.2 },
  { day: 7, amount: 500, multiplier: 1.5 },
];

// Profils utilisateurs de démo
const SEED_USERS = [
  {
    id: 'u-demo', username: 'JoueurDemo', email: 'demo@pronostix.fake', password: 'demo1234',
    avatar: '🧑', level: 4, xp: 320, balance: 3250, createdAt: '2026-06-01T10:00:00',
    inventory: ['sh01', 'sh08'], equippedFrame: 'sh01', equippedTheme: null,
    streak: 3, lastBonusClaim: null, isAdmin: false,
    friends: ['u-alex', 'u-lina'], friendRequests: [],
  },
  { id: 'u-alex', username: 'AlexPronos', email: 'alex@pronostix.fake', password: 'demo1234',
    avatar: '🦁', level: 7, xp: 810, balance: 5400, createdAt: '2026-05-10T10:00:00',
    inventory: ['sh02', 'sh06'], equippedFrame: 'sh02', equippedTheme: 'sh06',
    streak: 6, lastBonusClaim: null, isAdmin: false, friends: ['u-demo'], friendRequests: [] },
  { id: 'u-lina', username: 'LinaBets', email: 'lina@pronostix.fake', password: 'demo1234',
    avatar: '🐺', level: 5, xp: 540, balance: 2100, createdAt: '2026-05-20T10:00:00',
    inventory: ['sh08'], equippedFrame: null, equippedTheme: null,
    streak: 1, lastBonusClaim: null, isAdmin: false, friends: ['u-demo'], friendRequests: [] },
  { id: 'u-noah', username: 'NoahTips', email: 'noah@pronostix.fake', password: 'demo1234',
    avatar: '🦊', level: 2, xp: 90, balance: 1000, createdAt: '2026-07-01T10:00:00',
    inventory: [], equippedFrame: null, equippedTheme: null,
    streak: 0, lastBonusClaim: null, isAdmin: false, friends: [], friendRequests: ['u-demo'] },
  {
    id: 'u-admin', username: 'Admin', email: 'admin@pronostix.fake', password: 'admin1234',
    avatar: '🛠️', level: 99, xp: 0, balance: 0, createdAt: '2026-01-01T10:00:00',
    inventory: [], equippedFrame: null, equippedTheme: null,
    streak: 0, lastBonusClaim: null, isAdmin: true, friends: [], friendRequests: [],
  },
];

// Historique de paris de démo pour u-demo (indépendant des matchs, à titre d'exemple)
const SEED_BETS = [
  { id: 'b01', userId: 'u-demo', matchId: null, marketId: null, optionKey: 'oui',
    label: 'Pari football — Vainqueur du match', odds: 2.30, stake: 200,
    status: 'won', placedAt: '2026-07-13T12:00:00', settledAt: '2026-07-14T18:00:00' },
  { id: 'b02', userId: 'u-demo', matchId: null, marketId: null, optionKey: 'non',
    label: 'Pari football — Les deux équipes marquent', odds: 2.35, stake: 150,
    status: 'lost', placedAt: '2026-07-12T08:00:00', settledAt: '2026-07-12T20:00:00' },
];

const ANNOUNCEMENTS_SEED = [
  { id: 'a1', title: 'Bienvenue sur Pronostix', body: 'La plateforme de pronostics fictifs 100% sans argent réel. Amuse-toi et grimpe le classement entre amis !', date: '2026-07-01T00:00:00' },
];
