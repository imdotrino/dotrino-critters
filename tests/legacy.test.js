// La migración de las claves en español: una partida guardada antes del 2026-12-23 tiene que
// cargar con las mismas criaturas, y el servicio de render tiene que seguir reconociendo sus ids.
import { describe, it, expect } from 'vitest';
import { migrateGenomeId, migrateInstance, toRenderGenome } from '../src/critter/legacy.js';
import { makeCritter } from '../src/critter/forge.js';
import { fuse } from '../src/game/fusion.js';

const OLD = 'g:s7:fuego.agua+planta:peleador:3:1:1:20:0:0:-14:1';
const NEW = 'g:s7:fire.water+plant:bruiser:3:1:1:20:0:0:-14:1';
const SEEDLESS = 'g:agua:tanque:2:0:-1:3:1:1:0:0';

describe('migración de las claves guardadas en español', () => {
  it('traduce el elemento y el rol del genoma, y no toca nada más', () => {
    expect(migrateGenomeId(OLD)).toBe(NEW);
    expect(migrateGenomeId(NEW)).toBe(NEW);
    expect(migrateGenomeId('sm-abc')).toBe('sm-abc');
  });

  it('un genoma viejo sin semilla conserva su id y se lee en inglés', () => {
    expect(migrateGenomeId(SEEDLESS)).toBe(SEEDLESS);
    expect(makeCritter(SEEDLESS)).toMatchObject({ id: SEEDLESS, element: 'water', role: 'tank' });
  });

  it('las stats de una criatura guardada no cambian', () => {
    // valores calculados con el código anterior a la migración
    const c = makeCritter(migrateGenomeId(OLD));
    expect({ base: c.base, flanks: c.flanks, rarityIndex: c.rarityIndex }).toEqual({ base: { HP: 671, ATK: 132, DEF: 71, SPD: 74 }, flanks: false, rarityIndex: 4 });
  });

  it('traduce la instancia entera y es idempotente', () => {
    const saved = { uid: 'u1', id: OLD, level: 4, xp: 10, rol: 'defensa', target: 'rematador', policy: 'agresiva' };
    const out = migrateInstance(saved);
    expect(out).toEqual({ uid: 'u1', id: NEW, level: 4, xp: 10, actionRole: 'defender', target: 'finisher', policy: 'aggressive' });
    expect(migrateInstance(out)).toEqual(out);
  });

  it('traduce las listas y los objetos de prioridad viejos', () => {
    const saved = { uid: 'u1', id: 'sm-1', level: 1, xp: 0, rol: ['soporte', 'defensa'], target: { atacante: ['debil', 'rango'], soporte: ['mismo', 'vida'] } };
    expect(migrateInstance(saved)).toMatchObject({ actionRole: ['support', 'defender'], target: { attacker: ['weakest', 'ranged'], support: ['self', 'lowestHp'] } });
  });

  it('al servicio de render le llega el mismo id que antes', () => {
    expect(toRenderGenome(NEW)).toBe(OLD);
    expect(toRenderGenome(SEEDLESS)).toBe(SEEDLESS);
  });

  it('reforzar dos sin semilla da una hija con las claves en inglés', () => {
    const child = fuse(makeCritter(SEEDLESS), makeCritter('g:agua:tanque:2:0:-1:3:1:1:5:0'));
    expect(child).toMatchObject({ element: 'water.water', role: 'tank' });   // agua de las dos: antes se perdía la de una
  });
});
