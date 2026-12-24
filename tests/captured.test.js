// Las criaturas CAPTURADAS llevan ':' en el id (`e:semilla:nodo:i:v`). Reforzarlas metía ese id tal
// cual en el de la hija, que se leía corrida: otro elemento, otro rol y otra forma.
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { makeCritter, seedOfId, partsOf } from '../src/critter/forge.js';
import { fuseIngredients } from '../src/critter/types.js';
import { critterSvg } from '../src/critter/svg.js';
import { migrateGenomeId, migrateInstance, toRenderGenome } from '../src/critter/legacy.js';
import { fuse, fuseKind } from '../src/game/fusion.js';
import { allNodes, enemyTeam } from '../src/game/campaign.js';

// Enemigos reales de la campaña, que son los que se capturan.
const captured = ['uabc', 'umq1x2k7f3a9b'].flatMap((seed) => allNodes(seed).flatMap((n) => enemyTeam(n, seed)))
  .map((m) => makeCritter(m.id));
// Todas las parejas ordenadas de dos listas que se fusionan de ese modo.
const pairs = (as, bs, kind) => as.flatMap((a) => bs.filter((b) => fuseKind(a, b) === kind).map((b) => [a, b]));
// El id que guardaba la versión con el fallo: el de la madre, sin limpiar, en el sitio de la semilla.
const brokenId = (mother, element, role) => {
  const a = mother.appearance;
  return ['g', mother.id, element, role, a.head, a.thorax, a.abdomen, a.legs, a.legStyle, a.antennae ? 1 : 0, a.hue, a.pattern].join(':');
};
const SPANISH = { fire: 'fuego', water: 'agua', plant: 'planta', tank: 'tanque', bruiser: 'peleador', ranged: 'distancia', support: 'soporte' };
const SEEDLESS = 'g:agua:tanque:2:0:-1:3:1:1:0:0';

describe('fusionar criaturas capturadas', () => {
  it('reforzar da la misma criatura con los ingredientes de las dos', () => {
    const merges = pairs(captured, captured, 'merge');
    expect(merges.length).toBeGreaterThan(100);
    for (const [a, b] of merges) {
      expect(fuse(a, b)).toMatchObject({ role: a.role, appearance: a.appearance, rarity: a.rarity, element: fuseIngredients(a.element, b.element, 1) });
    }
  });

  it('ninguna fusión deja «:» en la semilla: el id siempre tiene 12 campos', () => {
    const mothers = [...captured.slice(0, 80), makeCritter('sm-abc-1'), makeCritter(SEEDLESS), makeCritter('g:agua:dps:0:0:-1:3:0:0:4:2')];
    for (const kind of ['merge', 'evolve', 'degrade']) {
      const found = pairs(mothers, mothers, kind);
      expect(found.length).toBeGreaterThan(0);
      for (const [a, b] of found) {
        const { id } = fuse(a, b);
        expect(id.split(':')).toHaveLength(12);
        expect(seedOfId(id)).not.toContain(':');
      }
    }
  });

  it('la hija se puede seguir reforzando sin perder rol, forma ni semilla', () => {
    const [a, b] = pairs(captured, captured, 'merge')[0];
    const child = fuse(a, b);
    const grand = fuse(child, b);
    expect(grand).toMatchObject({ role: a.role, appearance: a.appearance });
    expect(seedOfId(grand.id)).toBe(seedOfId(child.id));
  });

  it('dos capturadas distintas no comparten semilla', () => {
    const seeds = new Map();
    for (const [a, b] of pairs(captured, captured, 'merge')) seeds.set(a.id, seedOfId(fuse(a, b).id));
    expect(new Set(seeds.values()).size).toBe(seeds.size);
  });

  it('un mismo par da siempre la misma hija, también en otro proceso y solo con los ids', () => {
    const sample = ['merge', 'evolve', 'degrade'].flatMap((k) => pairs(captured, captured, k).slice(0, 40));
    const here = sample.map(([a, b]) => fuse(a, b));
    expect(here.map((c) => makeCritter(c.id))).toEqual(here);
    const code = `import { makeCritter } from './src/critter/forge.js'; import { fuse } from './src/game/fusion.js';
      console.log(JSON.stringify(JSON.parse(process.argv[1]).map(([a, b]) => fuse(makeCritter(a), makeCritter(b)))));`;
    const other = execFileSync(process.execPath, ['--input-type=module', '-e', code, JSON.stringify(sample.map(([a, b]) => [a.id, b.id]))], { encoding: 'utf8' });
    expect(JSON.parse(other)).toEqual(here);
  });
});

describe('criaturas ya guardadas con el id estropeado', () => {
  it('el id se repara: es la hija que da hoy la misma fusión', () => {
    for (const [a, b] of pairs(captured, captured, 'merge')) {
      const child = fuse(a, b);
      expect(migrateGenomeId(brokenId(a, child.element, child.role))).toBe(child.id);
      const es = child.element.replace(/[a-z]+/g, (k) => SPANISH[k]);
      expect(migrateGenomeId(brokenId(a, es, SPANISH[child.role] ?? child.role))).toBe(child.id);
    }
  });

  it('también la hija de una vieja sin semilla', () => {
    const child = fuse(makeCritter(SEEDLESS), makeCritter('g:planta:tanque:2:0:-1:3:1:1:5:0'));
    const fixed = migrateGenomeId('g:' + SEEDLESS + ':agua.planta:tanque:2:0:-1:3:1:1:0:0');
    expect(fixed).toBe(child.id);
    expect(makeCritter(fixed)).toMatchObject({ element: 'water.plant', role: 'tank' });
  });

  it('conserva lo demás de la instancia, es idempotente y al render le llega un id bien formado', () => {
    const saved = { uid: 'u9', id: 'g:e:uabc:3-2:0:4:planta+planta:peleador:1:-1:2:0:0:1:-7:1', level: 6, xp: 12, nick: 'Lola', alloc: { ATK: 3 } };
    const out = migrateInstance(saved);
    expect(out).toEqual({ ...saved, id: 'g:e.uabc.3-2.0.4:plant+plant:bruiser:1:-1:2:0:0:1:-7:1' });
    expect(migrateInstance(out)).toEqual(out);
    expect(toRenderGenome(out.id)).toBe('g:e.uabc.3-2.0.4:planta+planta:peleador:1:-1:2:0:0:1:-7:1');
  });

  it('lo que no se puede leer con seguridad se queda como está, y se puede dibujar', () => {
    const ids = [
      'g:e:fire:tank:0:4:NaN:0:0:0:-1:0',                  // hija de una estropeada: ya no dice qué era
      'g:e:uabc:3-2:0:4:plant:bruiser:1:-1:2:0:0:1',       // cortado
      'g:e:uabc:3-2:0:4:plasma:bruiser:1:-1:2:0:0:1:-7:1', // elemento que no existe
      'g:e:uabc:3-2:0:4:plant:bard:1:-1:2:0:0:1:-7:1',     // rol que no existe
    ];
    for (const id of ids) {
      expect(migrateGenomeId(id)).toBe(id);
      expect(critterSvg(makeCritter(id))).toContain('<svg');
      expect(partsOf(makeCritter(id).appearance)).toBeGreaterThan(0);
    }
  });

  it('una entrada sin id no tumba la carga de las demás', () => {
    for (const bad of [null, { uid: 'x', level: 1 }, { uid: 'y', id: 5 }]) expect(migrateInstance(bad)).toBe(bad);
  });

  it('no toca las salvajes, las capturadas sin fusionar ni las que ya están bien', () => {
    for (const id of ['sm-abc', 'start-1-2', 'e:uabc:3-2:0:4', SEEDLESS, 'g:s7:fire.water+plant:bruiser:3:1:1:20:0:0:-14:1']) expect(migrateGenomeId(id)).toBe(id);
  });
});
