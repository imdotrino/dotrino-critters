// i18n reactivo (es/en). Las etiquetas de elementos/roles/rarezas viven en sus
// propios módulos (types/roles/forge) con campos es/en.
import { reactive } from 'vue';

// El idioma lo manda el <dotrino-topbar>, que lo persiste en la clave COMPARTIDA
// del ecosistema ('dotrino.lang'): así la preferencia viaja entre apps. La clave
// vieja y propia ('critters_lang') se migra UNA vez para no resetear al usuario.
const LANG_KEY = 'dotrino.lang';
const LANG_KEY_OLD = 'critters_lang';

/** @returns {'es' | 'en'} */
function readLang () {
  let s = null;
  try { s = localStorage.getItem(LANG_KEY); } catch {}
  if (s === 'es' || s === 'en') return s;
  // Migración única desde la clave propia anterior al topbar.
  let old = null;
  try { old = localStorage.getItem(LANG_KEY_OLD); } catch {}
  if (old === 'es' || old === 'en') {
    try { localStorage.setItem(LANG_KEY, old); localStorage.removeItem(LANG_KEY_OLD); } catch {}
    return old;
  }
  return (navigator.language || 'es').toLowerCase().startsWith('en') ? 'en' : 'es';
}

export const i18n = reactive({ lang: readLang() });

/** @param {string} l */
export function setLang (l) { if (l !== 'es' && l !== 'en') return; i18n.lang = l; try { localStorage.setItem(LANG_KEY, l); } catch {} document.documentElement.lang = l; }

/** @type {Record<'es' | 'en', Record<string, string>>} */
const STR = {
  es: {
    storeProblem: 'No se pudo abrir tu almacén: esta partida no se guardará.',
    campaign: 'Campaña', collection: 'Colección', team: 'Equipo', summon: 'Invocar',
    coins: 'Monedas', frags: 'Fragmentos', level: 'Nivel', lv: 'Nv',
    fight: 'Pelear', back: 'Volver', close: 'Cerrar',
    summonBtn: 'Invocar', summonHint: 'Gasta monedas y consigue una criatura nueva (única por su semilla).',
    noCoins: 'No te alcanzan las monedas', noFrags: 'No tienes fragmentos',
    feed: 'Alimentar', feedHint: 'Gasta fragmentos para dar XP.',
    teamEmpty: 'Coloca al menos una criatura en la rejilla para pelear.',
    teamFull: 'Equipo completo (máx. 5).',
    slotHint: 'Arrastra una criatura del banco a una casilla; arrástrala entre casillas para reordenar (suéltala fuera para quitarla). Tócala para ver y configurar. La columna central es la más protegida.',
    remove: 'Quitar', place: 'Colocar', selected: 'Seleccionada',
    levelLocked: 'Bloqueado', reward: 'Recompensa', captured: '¡Capturaste a',
    victory: '¡Victoria!', defeat: 'Derrota', draw: 'Empate',
    rounds: 'rondas', cycles: 'ciclos', yourTeam: 'Tu equipo', enemy: 'Rival',
    flanker: 'Flanquea', frontline: 'Frontal', summary: 'Resumen', damageTaken: 'Daño recibido total',
    lblHp: 'Vida', lblDamage: 'Daño', lblTaken: 'Recibido',
    points: 'Puntos', reset: 'Resetear', lblFree: 'libres',
    replay: 'Repetir', next: 'Siguiente', watchBattle: 'Ver batalla', viewField: 'Ver campo', fightAgain: 'Pelear de nuevo', stunned: 'Aturdido',
    statHP: 'VIDA', statATK: 'ATQ', statDEF: 'DEF', statSPD: 'VEL',
    passive: 'Pasiva', active: 'Activa', type: 'Tipo', role: 'Rol', rarity: 'Rareza',
    collectionEmpty: 'Aún no tienes criaturas. Invoca una o gana niveles para capturarlas.',
    newCritter: '¡Nueva criatura!',
    movement: 'Movimiento',
    target: 'Objetivo',
    targetHint: 'Elige un rol y un objetivo. Cada uno aplica una estrategia con su orden de prioridades.',
    fusion: 'Fusión', fuse: 'Fusionar',
    fusionHint: 'Fusiona dos Critters de la MISMA rareza: si difieren en una pieza EVOLUCIONAN (+1 pieza); si son idénticos se REFUERZAN (mismo Critter, +ingredientes y XP); si difieren en más, DEVOLUCIONAN (intersección).',
    fusionPick: 'Elige el primer Critter',
    fusionPick2: 'Elige el segundo (misma rareza; los incompatibles se deshabilitan)',
    fusionRanksUp: 'sube rareza', fusionWeak: 'débil', degrade: 'Degradar',
    evolve: 'Evolucionar', devolve: 'Devolucionar', reinforce: 'Reforzar', evolveNote: 'Evoluciona: unión (+1 pieza)', devolveNote: 'Devoluciona: intersección (pierde lo diferente)', reinforceNote: 'Refuerza: mismo Critter, +ingredientes y XP',
    webHint: 'Arrastra para mover el mapa · toca un nivel para ver el encuentro',
    enemies: 'Enemigos', speed: 'Velocidad', terrain: 'Terreno', boostsElement: 'favorece a su elemento',
    bossHidden: 'Equipo oculto hasta derrotar al jefe.',
    stars: 'Estrellas', star1: 'Victoria', star2: 'Rápido', star3: 'Sin bajas', star2obj: '≤ {n} ciclos',
    starsMissing: 'Faltan {n}★ para entrar a este terreno', newRecord: '¡récord!',
    tabStats: 'Stats', tabElement: 'Elemento', tabAbilities: 'Habilidades', tabCombat: 'Combate', lastBattle: 'Último enfrentamiento', perRole: 'por rol', nickname: 'Apodo (la raza queda entre paréntesis)', nicknamePh: 'Apodo',
    composition: 'Composición de ingredientes', ingredients: 'ingredientes', distinct: 'distintos',
    toMap: 'Al mapa', lineup: 'Alineación', newLineup: 'Nueva', yourLineup: 'Tu alineación',
    bench: 'Banquillo', benchEmpty: 'Todos los Critters están en alguna alineación.', use: 'Usar', inUse: 'En uso',
    teamHint: 'Arrastra entre alineaciones y banquillo. La columna derecha (▶) es el frente, hacia el rival. Toca un Critter para ver/configurar.',
    range: 'Rango',
    eraseTitle: 'Borrar datos del juego',
    eraseWarn: 'Se borrará tu colección, equipo, monedas y progreso de campaña. Esta acción no se puede deshacer.',
    eraseAll: 'Borrar todo', cancel: 'Cancelar',
    chooseStarter: 'Elige tu primera criatura',
    chooseStarterHint: 'Empiezas con una. Gana batallas para conseguir más (capturas, monedas e invocaciones).',
    choose: 'Elegir',
  },
  en: {
    storeProblem: 'Could not open your storage: this game will not be saved.',
    campaign: 'Campaign', collection: 'Collection', team: 'Team', summon: 'Summon',
    coins: 'Coins', frags: 'Fragments', level: 'Level', lv: 'Lv',
    fight: 'Fight', back: 'Back', close: 'Close',
    summonBtn: 'Summon', summonHint: 'Spend coins to get a brand-new critter (unique by its seed).',
    noCoins: 'Not enough coins', noFrags: 'No fragments',
    feed: 'Feed', feedHint: 'Spend fragments to grant XP.',
    teamEmpty: 'Place at least one critter on the grid to fight.',
    teamFull: 'Team full (max 5).',
    slotHint: 'Drag a critter from the bench onto a cell; drag between cells to reorder (drop outside to remove). Tap it to view and configure. The center column is the most protected.',
    remove: 'Remove', place: 'Place', selected: 'Selected',
    levelLocked: 'Locked', reward: 'Reward', captured: 'You captured',
    victory: 'Victory!', defeat: 'Defeat', draw: 'Draw',
    rounds: 'rounds', cycles: 'cycles', yourTeam: 'Your team', enemy: 'Enemy',
    flanker: 'Flanker', frontline: 'Frontline', summary: 'Summary', damageTaken: 'Total damage taken',
    lblHp: 'HP', lblDamage: 'Dmg', lblTaken: 'Taken',
    points: 'Points', reset: 'Reset', lblFree: 'free',
    replay: 'Replay', next: 'Next', watchBattle: 'Watch battle', viewField: 'View field', fightAgain: 'Fight again', stunned: 'Stunned',
    statHP: 'HP', statATK: 'ATK', statDEF: 'DEF', statSPD: 'SPD',
    passive: 'Passive', active: 'Active', type: 'Type', role: 'Role', rarity: 'Rarity',
    collectionEmpty: 'No critters yet. Summon one or win levels to capture them.',
    newCritter: 'New critter!',
    movement: 'Movement',
    target: 'Target',
    targetHint: 'Pick a role and a target. Each one applies a strategy with its own priority order.',
    fusion: 'Fusion', fuse: 'Fuse',
    fusionHint: 'Fuse two Critters of the SAME rarity: differ by one piece → EVOLVE (+1 piece); identical → REINFORCE (same Critter, +ingredients & XP); differ by more → DEVOLVE (intersection).',
    fusionPick: 'Pick the first Critter',
    fusionPick2: 'Pick the second (same rarity; incompatible ones are disabled)',
    fusionRanksUp: 'ranks up', fusionWeak: 'weak', degrade: 'Degrade',
    evolve: 'Evolve', devolve: 'Devolve', reinforce: 'Reinforce', evolveNote: 'Evolves: union (+1 piece)', devolveNote: 'Devolves: intersection (loses differing parts)', reinforceNote: 'Reinforce: same critter, +ingredients & XP',
    webHint: 'Drag to move the map · tap a level for the encounter',
    enemies: 'Enemies', speed: 'Speed', terrain: 'Terrain', boostsElement: 'boosts its element',
    bossHidden: 'Team hidden until you beat the boss.',
    stars: 'Stars', star1: 'Win', star2: 'Fast', star3: 'No losses', star2obj: '≤ {n} cycles',
    starsMissing: 'Need {n}★ to enter this terrain', newRecord: 'record!',
    tabStats: 'Stats', tabElement: 'Element', tabAbilities: 'Abilities', tabCombat: 'Combat', lastBattle: 'Last battle', perRole: 'per role', nickname: 'Nickname (race stays in parentheses)', nicknamePh: 'Nickname',
    composition: 'Ingredient composition', ingredients: 'ingredients', distinct: 'distinct',
    toMap: 'To map', lineup: 'Lineup', newLineup: 'New', yourLineup: 'Your lineup',
    bench: 'Bench', benchEmpty: 'All critters are in a lineup.', use: 'Use', inUse: 'In use',
    teamHint: 'Drag between lineups and bench. The right column (▶) is the front, toward the enemy. Tap a critter to view/configure.',
    range: 'Range',
    eraseTitle: 'Delete game data',
    eraseWarn: 'This wipes your collection, team, coins and campaign progress. This cannot be undone.',
    eraseAll: 'Delete all', cancel: 'Cancel',
    chooseStarter: 'Choose your first critter',
    chooseStarterHint: 'You start with one. Win battles to get more (captures, coins and summons).',
    choose: 'Choose',
  },
};

/** @param {string} k @returns {string} */
export function t (k) { return (STR[i18n.lang] || STR.es)[k] ?? STR.es[k] ?? k; }
/** Texto localizado de un objeto {es,en}. */
/**
 * @param {Partial<Record<'es' | 'en', string>> | null | undefined} obj
 * @returns {string}
 */
export function loc (obj) { if (!obj) return ''; return obj[i18n.lang] || obj.es || obj.en || ''; }
