// MIGRACIÓN de las claves en español (2026-12-23). Hasta esa fecha los elementos, los roles y los
// objetivos se guardaban en español, y los dos primeros van DENTRO del id de una criatura
// fusionada. Aquí está todo lo que sabe de esas claves:
//  - `migrateInstance`: lo guardado se pasa a inglés al cargar la partida (game/state.js).
//  - `repairSeed`: hasta esa misma fecha, reforzar una capturada guardaba una hija con ':' dentro de
//    la semilla. Se arregla al cargar, junto con lo anterior.
//  - `parseLegacyGenome`: los ids más viejos, sin semilla, NO se reescriben. Su semilla es el id
//    entero, y cambiarlo cambiaría las stats y las habilidades de la criatura.
//  - `toRenderGenome`: el servicio de render 3D (tools/lambda) habla las claves en español y sus
//    imágenes se guardan por el hash de ese id. Al servicio se le sigue hablando así.
// Las tres primeras se quitan el 2027-12-23. La última, cuando el servicio hable inglés.
import { ELEMENTS } from './types.js';
import { ROLES } from './roles.js';
/** @import { Instance } from '../types.js' */

/** @type {Record<string, string>} */
const ELEMENT = { fuego: 'fire', agua: 'water', planta: 'plant' };
/** @type {Record<string, string>} */
const ROLE = { tanque: 'tank', peleador: 'bruiser', distancia: 'ranged', soporte: 'support' };
// Rol de acción, política y objetivo de una instancia (incluidas las listas de prioridad viejas).
/** @type {Record<string, string>} */
const BEHAVIOR = {
  atacante: 'attacker', defensa: 'defender', soporte: 'support',
  agresiva: 'aggressive', defensiva: 'defensive',
  rematador: 'finisher', oportunista: 'opportunist', cazador: 'hunter', verdugo: 'executioner', certero: 'marksman',
  rango: 'ranged', debil: 'weakest', fuerte: 'strongest', cercano: 'nearest',
  herido: 'wounded', vida: 'lowestHp', frente: 'frontline', mismo: 'self',
};

/** @param {Record<string, string>} map */
const invert = (map) => Object.fromEntries(Object.entries(map).map(([a, b]) => [b, a]));
const ELEMENT_BACK = invert(ELEMENT), ROLE_BACK = invert(ROLE);

/**
 * Traduce cada base de un elemento ("fuego.fuego+agua"); lo que no conoce lo deja igual.
 * @param {string} element
 * @param {Record<string, string>} map
 */
const mapElement = (element, map) => element.replace(/[^+.]+/g, (base) => map[base] ?? base);

/** @param {string | undefined} s */
const isLegacyElement = (s) => !!s && s.split('+').every((c) => c in ELEMENT);

/**
 * Cambia elemento y rol de un genoma con semilla (`g:semilla:elemento:rol:…`).
 * @param {string} id
 * @param {Record<string, string>} elements
 * @param {Record<string, string>} roles
 * @returns {string}
 */
function mapGenome (id, elements, roles) {
  if (!id.startsWith('g:')) return id;   // salvaje: el id no lleva claves
  const p = id.split(':');
  if (isLegacyElement(p[1])) return id;   // sin semilla: el id entero ES la semilla
  if (p[2]) p[2] = mapElement(p[2], elements);
  if (p[3]) p[3] = roles[p[3]] ?? p[3];
  return p.join(':');
}

const FIELDS = 10;   // lo que va detrás de la semilla: elemento, rol y las 8 cifras de la forma

/**
 * Quita los ':' de la semilla de un genoma estropeado (`g:e:semilla:nodo:i:elemento:rol:…`). Los
 * campos de detrás se guardaron enteros: se leen desde el final y no se inventa nada. Si alguno no
 * es válido, el id se queda como está. Sale igual que lo escribe hoy `genomeId`.
 * @param {string} id
 * @returns {string}
 */
function repairSeed (id) {
  const p = id.split(':');
  if (p[0] !== 'g' || p.length <= FIELDS + 2) return id;
  const fields = p.slice(-FIELDS);
  const [element, role, ...shape] = fields;
  const readable = element.split(/[+.]/).every((base) => ELEMENTS.includes(ELEMENT[base] ?? base))
    && ROLES.includes(ROLE[role] ?? role) && shape.every((n) => /^-?\d+$/.test(n));
  return readable ? ['g', p.slice(1, -FIELDS).join('.'), ...fields].join(':') : id;
}

/**
 * El id de una criatura guardada, bien formado y con las claves en inglés. Idempotente.
 * @param {string} id
 * @returns {string}
 */
export const migrateGenomeId = (id) => mapGenome(repairSeed(id), ELEMENT, ROLE);

/**
 * El genoma tal como lo entiende el servicio de render 3D.
 * @param {string} id
 * @returns {string}
 */
export const toRenderGenome = (id) => mapGenome(id, ELEMENT_BACK, ROLE_BACK);

/**
 * Las partes de un genoma viejo sin semilla (`g:elemento:rol:…`) con las claves en inglés, o null
 * si el id no es de ese formato.
 * @param {string[]} parts  el id partido por ':'
 * @returns {string[] | null}
 */
export function parseLegacyGenome (parts) {
  if (!isLegacyElement(parts[1])) return null;
  return [mapElement(parts[1], ELEMENT), ROLE[parts[2]] ?? parts[2], ...parts.slice(3)];
}

/**
 * Una clave suelta, una lista de prioridad o el objeto viejo de listas por rol.
 * @param {unknown} value
 * @returns {unknown}
 */
function mapBehavior (value) {
  if (typeof value === 'string') return BEHAVIOR[value] ?? value;
  if (Array.isArray(value)) return value.map(mapBehavior);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [BEHAVIOR[k] ?? k, mapBehavior(v)]));
  return value;
}

/**
 * Una instancia guardada, con las claves en inglés (`rol` pasa a `actionRole`). Idempotente.
 * @param {Instance & { rol?: unknown }} saved
 * @returns {Instance}
 */
export function migrateInstance (saved) {
  // Sin id no hay nada que traducir. Un fallo aquí dejaría la partida sin cargar, y al guardar se perdería entera.
  if (typeof saved?.id !== 'string') return saved;
  const { rol, ...rest } = saved;
  /** @type {Record<string, unknown>} */
  const out = { ...rest, id: migrateGenomeId(saved.id) };
  const actionRole = saved.actionRole ?? rol;
  if (actionRole != null) out.actionRole = mapBehavior(actionRole);
  if (saved.target != null) out.target = mapBehavior(saved.target);
  if (saved.policy != null) out.policy = mapBehavior(saved.policy);
  return /** @type {Instance} */ (/** @type {unknown} */ (out));   // las listas viejas las normaliza battle/policies.js
}
