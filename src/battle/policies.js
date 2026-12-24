// Comportamiento del critter en el campo, en dos ejes editables por instancia:
//  - POLÍTICA de movimiento: cómo se desplaza (avanzar / aguantar).
//  - PRIORIDAD de objetivo: una LISTA ORDENADA de criterios. El critter ataca al
//    primero de la lista que tenga un objetivo válido (p. ej. "soporte → a distancia
//    → débil": si no hay soporte enemigo, prueba a distancia, y si no, remata al débil).

// ROL DE ACCIÓN: el jugador elige UNO (atacante/defensa/soporte) — es el rol VISIBLE.
// Por detrás cada rol primario se expande a una SECUENCIA FIJA de fallback (nada de
// ordenar permutaciones): el critter usa el PRIMER rol aplicable de la secuencia. Soporte
// solo si puede curar y NO lo están atacando; defensa si lo atacan o está herido; atacante
// siempre (fallback). El role de stats (tanque/dps/...) queda interno y solo da el default.
/** @import { Targets, Text } from '../types.js' */
/** @typedef {{ es: string, en: string, d: Text }} Info */

export const ACTION_ROLE_KEYS = ['attacker', 'defender', 'support'];
/** @type {Record<string, Info>} */
export const ACTION_ROLE_INFO = {
  attacker: { es: 'Atacante', en: 'Attacker', d: { es: 'Avanza y ataca al enemigo.', en: 'Advances and attacks.' } },
  defender:  { es: 'Defensa',  en: 'Defense',  d: { es: 'Aguanta; se defiende cuando lo atacan o está herido.', en: 'Holds; defends when attacked or hurt.' } },
  support:  { es: 'Soporte',  en: 'Support',  d: { es: 'Cura/buffa si hay a quién y no lo atacan; si no, ataca.', en: 'Heals/buffs when possible and safe; else attacks.' } },
};
// Secuencia FIJA de fallback de cada rol primario (clave→permutación de ACTION_ROLE_KEYS).
/** @type {Record<string, string[]>} */
const ACTION_ROLE_SEQ = {
  attacker: ['attacker', 'defender', 'support'],
  defender:  ['defender', 'attacker', 'support'],
  support:  ['support', 'defender', 'attacker'],
};
// Rol de acción por defecto según el role INTERNO de stats.
/** @param {string | null | undefined} role */
export function defaultActionRole (role) {
  if (role === 'support') return 'support';
  if (role === 'tank') return 'defender';
  return 'attacker';
}
// Expande el rol primario (string) a su secuencia FIJA. Tolera legacy (array → toma el
// primero), parcial/vacío/desconocido → cae al default por role interno.
/**
 * @param {unknown} actionRole
 * @param {string} role
 * @returns {string[]}
 */
export function normalizeActionRole (actionRole, role) {
  const first = Array.isArray(actionRole) ? actionRole[0] : actionRole;   // legacy: era una permutación; quédate con el primario
  const key = (typeof first === 'string' && ACTION_ROLE_SEQ[first]) ? first : defaultActionRole(role);
  return ACTION_ROLE_SEQ[key].slice();
}
// Rol primario (string) elegido — para que la UI marque el botón activo.
/**
 * @param {unknown} actionRole
 * @param {string | null | undefined} role
 * @returns {string}
 */
export function primaryActionRole (actionRole, role) {
  if (Array.isArray(actionRole)) actionRole = actionRole[0];
  return (typeof actionRole === 'string' && ACTION_ROLE_SEQ[actionRole]) ? actionRole : defaultActionRole(role);
}

export const POLICIES = ['aggressive', 'defensive'];
/** @type {Record<string, Info>} */
export const POLICY_INFO = {
  aggressive:  { es: 'Agresiva',  en: 'Aggressive', d: { es: 'Avanza, flanquea y ataca al enemigo.', en: 'Advances, flanks and attacks.' } },
  defensive: { es: 'Defensiva', en: 'Defensive',  d: { es: 'Aguanta su posición; solo ataca lo que entra en rango.', en: 'Holds position; only attacks what comes in range.' } },
};
// Por defecto TODAS avanzan/flanquean; la defensiva es opt-in del jugador.
/** @param {string} role */
export function defaultPolicy (role) { return 'aggressive'; }

// Criterios de objetivo (la prioridad es una permutación de TODOS estos):
//  - filtros por rol/tipo (pueden quedar vacíos → se cae al siguiente):
//      support (sanadores/buffers), ranged (enemigos a distancia)
//  - selectores que SIEMPRE resuelven (terminan la cadena):
//      weakest (menos vida), strongest (más poder), nearest (más cerca)
export const TARGET_KEYS = ['support', 'ranged', 'weakest', 'strongest', 'nearest'];
/** @type {Record<string, Info>} */
export const TARGET_INFO = {
  support: { es: 'Soporte',     en: 'Support',   d: { es: 'Sanadores y buffs primero.', en: 'Healers/buffers first.' } },
  ranged:   { es: 'A distancia', en: 'Ranged',    d: { es: 'Enemigos a distancia primero.', en: 'Ranged enemies first.' } },
  weakest:   { es: 'Más débil',   en: 'Weakest',   d: { es: 'El de menos vida (rematar).', en: 'Lowest-HP enemy (finish off).' } },
  strongest:  { es: 'Más fuerte',  en: 'Strongest', d: { es: 'El de más poder (vida+ataque).', en: 'Highest-power enemy.' } },
  nearest: { es: 'Más cercano', en: 'Nearest',   d: { es: 'El enemigo más cercano.', en: 'Nearest enemy.' } },
};

/**
 * @param {string} role
 * @returns {string[]}
 */
export function defaultTarget (role) {
  if (role === 'dps') return ['weakest', 'nearest', 'strongest', 'ranged', 'support'];
  if (role === 'ranged') return ['support', 'ranged', 'weakest', 'nearest', 'strongest'];
  if (role === 'control') return ['support', 'ranged', 'weakest', 'nearest', 'strongest'];
  if (role === 'support') return ['nearest', 'weakest', 'strongest', 'ranged', 'support'];
  return ['nearest', 'strongest', 'weakest', 'ranged', 'support'];   // tanque / peleador
}

// Devuelve SIEMPRE una permutación completa y válida de TARGET_KEYS:
// tolera legacy (string), arrays parciales o con claves desconocidas, y vacío.
/**
 * @param {unknown} target
 * @param {string} role
 */
export function normalizeTarget (target, role) {
  return normPerm(target, defaultTarget(role));
}
/**
 * @param {unknown} target
 * @param {string[]} base
 * @param {string[]} [keys]
 * @returns {string[]}
 */
function normPerm (target, base, keys = TARGET_KEYS) {
  if (typeof target === 'string') target = [target];
  if (!Array.isArray(target) || !target.length) return base.slice();
  const seen = new Set();
  /** @type {string[]} */
  const out = [];
  for (const k of target) if (keys.includes(k) && !seen.has(k)) { seen.add(k); out.push(k); }
  for (const k of base) if (!seen.has(k)) out.push(k);   // completa lo que falte
  return out;
}

// Criterios de objetivo del SOPORTE: sobre los ALIADOS (a quién ayudar), no enemigos.
export const ALLY_KEYS = ['wounded', 'lowestHp', 'frontline', 'self'];
/** @type {Record<string, Info>} */
export const ALLY_INFO = {
  wounded: { es: 'Más herido (%)', en: 'Most wounded (%)', d: { es: 'El aliado con menor % de vida.', en: 'Ally with lowest HP %.' } },
  lowestHp:   { es: 'Menos vida',     en: 'Lowest HP',        d: { es: 'El aliado con menos vida absoluta.', en: 'Ally with lowest raw HP.' } },
  frontline: { es: 'Del frente',     en: 'Frontline',        d: { es: 'El aliado más adelantado (recibe el daño).', en: 'Most advanced ally (takes the hits).' } },
  self:  { es: 'Sí mismo',       en: 'Self',             d: { es: 'Se cura/buffa a sí mismo.', en: 'Heals/buffs itself.' } },
};
/** @returns {string[]} a quién ayuda el soporte, en orden */
export const defaultAlly = () => ['wounded', 'lowestHp', 'frontline', 'self'];

// OBJETIVO con NOMBRE (adjetivo): el jugador elige UNO; cada adjetivo mapea a una
// SECUENCIA FIJA de criterios de enemigo (nada de ordenar). `seq` es la prioridad: el
// critter ataca al primero de la lista con candidato válido. Aplica a los roles que
// atacan ENEMIGOS (atacante/defensa); el soporte usa siempre su prioridad de ALIADOS.
export const OBJ_KEYS = ['finisher', 'opportunist', 'hunter', 'executioner', 'marksman'];
/** @type {Record<string, Info & { seq: string[] }>} */
export const OBJ_INFO = {
  finisher:   { es: 'Rematador',   en: 'Finisher',     d: { es: 'Va por el más débil para rematar.', en: 'Goes for the weakest to finish it off.' }, seq: ['weakest', 'nearest', 'strongest', 'ranged', 'support'] },
  opportunist: { es: 'Oportunista', en: 'Opportunist',  d: { es: 'Golpea al enemigo más cercano.', en: 'Hits the nearest enemy.' }, seq: ['nearest', 'weakest', 'strongest', 'ranged', 'support'] },
  hunter:     { es: 'Cazador',     en: 'Hunter',       d: { es: 'Caza al más fuerte (más poder).', en: 'Hunts the strongest (most power).' }, seq: ['strongest', 'nearest', 'weakest', 'ranged', 'support'] },
  executioner:     { es: 'Verdugo',     en: 'Executioner',  d: { es: 'Va primero por sanadores y soportes.', en: 'Targets healers/support first.' }, seq: ['support', 'ranged', 'weakest', 'nearest', 'strongest'] },
  marksman:     { es: 'Certero',     en: 'Marksman',     d: { es: 'Prioriza a los enemigos a distancia.', en: 'Prioritizes ranged enemies.' }, seq: ['ranged', 'support', 'weakest', 'nearest', 'strongest'] },
};
// Secuencia FIJA de criterios de un adjetivo (clave→[criterios]). Default si no existe.
/**
 * @param {string} key
 * @returns {string[]}
 */
export function objSeq (key) {
  return (OBJ_INFO[key] ? OBJ_INFO[key].seq : OBJ_INFO[defaultObj()].seq).slice();
}
// Adjetivo por defecto según el role INTERNO de stats.
/** @param {string | null} [role] */
export function defaultObj (role) {
  if (role === 'dps') return 'finisher';
  if (role === 'ranged' || role === 'control') return 'marksman';
  return 'opportunist';   // tanque / peleador / soporte / desconocido
}
// Adjetivo elegido (string) — para que la UI marque el botón activo. Tolera legacy.
/**
 * @param {unknown} target
 * @param {string | null | undefined} role
 * @returns {string}
 */
export function objPrimary (target, role) {
  if (typeof target === 'string' && OBJ_INFO[target]) return target;
  return defaultObj(role);
}
// PRIORIDAD de objetivo POR ROL. attacker/defender = ENEMIGOS; support = ALIADOS (ayuda).
// Construido desde el ADJETIVO elegido (string). Tolera legacy: string adjetivo, o el
// viejo objeto/array de permutaciones por rol (normalizado por compat).
/**
 * @param {unknown} target
 * @param {string} role
 * @returns {Targets}
 */
export function normalizeTargets (target, role) {
  // Adjetivo nuevo (string con nombre conocido) → secuencia FIJA para los dos roles que atacan.
  if (typeof target === 'string') {
    const seq = OBJ_INFO[target] ? objSeq(target) : objSeq(defaultObj(role));
    return { attacker: seq.slice(), defender: seq.slice(), support: defaultAlly() };
  }
  // Legacy: array (una sola lista) u objeto { attacker, defender, support } de permutaciones.
  const legacy = Array.isArray(target) ? target : null;
  const def = objSeq(defaultObj(role));
  // El objeto viejo de permutaciones por rol: cada lista se valida en `normPerm`.
  const byRole = /** @type {{ attacker?: unknown, defender?: unknown, support?: unknown } | null | undefined} */ (target);
  return {
    attacker: normPerm(legacy || (byRole && byRole.attacker), def),
    defender: normPerm(legacy || (byRole && byRole.defender), def),
    support: normPerm(byRole && byRole.support, defaultAlly(), ALLY_KEYS),
  };
}
