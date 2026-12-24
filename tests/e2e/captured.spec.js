import { test, expect } from '@playwright/test'

// Una colección con de todo: vieja sin semilla, en español, estropeada por reforzar una capturada,
// hija de una estropeada (ya no se sabe qué era), salvajes y nuevas.
const COLLECTION = [
  { uid: 'u1', id: 'g:agua:tanque:2:0:-1:3:1:1:0:0', level: 2, xp: 0 },
  { uid: 'u2', id: 'g:s7:fuego.agua+planta:peleador:3:1:1:20:0:0:-14:1', level: 4, xp: 5, rol: 'defensa' },
  { uid: 'u3', id: 'g:e:uabc:3-2:0:4:planta+planta:peleador:1:-1:2:0:0:1:-7:1', level: 6, xp: 12, nick: 'Lola' },
  { uid: 'u4', id: 'g:e:fuego:tanque:0:4:NaN:0:0:0:-1:0', level: 3, xp: 0 },
  { uid: 'u5', id: 'sm-abc', level: 1, xp: 0 },
  { uid: 'u6', id: 'g:s9:fire+water:dps:0:1:1:3:0:1:4:2', level: 1, xp: 0 },
]
const LOADED = [
  'g:agua:tanque:2:0:-1:3:1:1:0:0',
  'g:s7:fire.water+plant:bruiser:3:1:1:20:0:0:-14:1',
  'g:e.uabc.3-2.0.4:plant+plant:bruiser:1:-1:2:0:0:1:-7:1',
  'g:e:fire:tank:0:4:NaN:0:0:0:-1:0',
  'sm-abc',
  'g:s9:fire+water:dps:0:1:1:3:0:1:4:2',
]

async function open (page, collection) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript((list) => {
    if (window !== window.top) return   // también corre en los iframes, que aquí no cargan
    if (sessionStorage.getItem('seeded')) return   // al recargar se conserva lo que guardó la app
    sessionStorage.setItem('seeded', '1')
    localStorage.clear()
    localStorage.setItem('critters.save', JSON.stringify({
      collection: list, wallet: { coins: 10, frags: 1 },
      lineups: [{ id: 'l1', name: 'A', team: [list[0].uid, null, null, null, list[1].uid, null, null, null, null] }],
      activeLineup: 'l1', seed: 'uabc', cleared: ['core'], stars: { core: 2 },
    }))
  }, collection)
  await page.goto('/')
  await expect(page.locator('.tabs')).toBeVisible()
  return errors
}
const loaded = (page) => page.evaluate(async () => JSON.parse(JSON.stringify((await import('/src/game/state.js')).game.collection)))
// directo al elemento: si hay un tutorial abierto, el clic normal lo recibe él
const goFusion = (page) => page.getByTestId('tab-fusion').dispatchEvent('click')

test('una colección con criaturas viejas, en español, estropeadas y nuevas carga entera', async ({ page }) => {
  const errors = await open(page, COLLECTION)
  for (let round = 0; round < 2; round++) {
    const got = await loaded(page)
    expect(got.map((c) => c.id)).toEqual(LOADED)
    expect(got.map(({ uid, level, xp }) => [uid, level, xp])).toEqual(COLLECTION.map(({ uid, level, xp }) => [uid, level, xp]))
    expect(got[2].nick).toBe('Lola')
    await goFusion(page)
    await expect(page.locator('.fcell')).toHaveCount(COLLECTION.length)
    await page.reload()   // segunda vuelta: lo ya guardado se lee igual
    await expect(page.locator('.tabs')).toBeVisible()
  }
  expect(errors).toEqual([])
})

const BACKUP = 'critters.save.before-2026-12-23'
const stored = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)

test('antes de migrar queda una copia de la partida tal como estaba, y no se pisa después', async ({ page }) => {
  await open(page, COLLECTION)
  for (let round = 0; round < 2; round++) {
    const kept = await stored(page, BACKUP)
    expect(kept.collection).toEqual(COLLECTION)
    expect(kept).toMatchObject({ wallet: { coins: 10, frags: 1 }, activeLineup: 'l1', seed: 'uabc', cleared: ['core'] })
    expect((await stored(page, 'critters.save')).collection.map((c) => c.id)).toEqual(LOADED)
    await page.reload()
    await expect(page.locator('.tabs')).toBeVisible()
  }
})

test('una partida que no hay que migrar no deja copia', async ({ page }) => {
  await open(page, [COLLECTION[4], COLLECTION[5]])
  expect(await stored(page, BACKUP)).toBeNull()
})

test('una entrada sin id no borra la partida', async ({ page }) => {
  await open(page, [COLLECTION[1], COLLECTION[2], { uid: 'roto', level: 1, xp: 0 }])
  expect((await stored(page, 'critters.save')).collection.map((c) => c.uid)).toEqual(['u2', 'u3', 'roto'])
})

test('reforzar dos capturadas en pantalla da la criatura de la vista previa', async ({ page }) => {
  // dos enemigos reales de la campaña `uabc` que se refuerzan entre sí
  const errors = await open(page, [COLLECTION[4], COLLECTION[5]])
  const mothers = await page.evaluate(async () => {
    const { allNodes, enemyTeam } = await import('/src/game/campaign.js')
    const { makeCritter } = await import('/src/critter/forge.js')
    const { fuseKind } = await import('/src/game/fusion.js')
    const { game } = await import('/src/game/state.js')
    const all = allNodes('uabc').flatMap((n) => enemyTeam(n, 'uabc')).map((m) => makeCritter(m.id))
    const [a, b] = all.flatMap((x) => all.filter((y) => x.role !== 'tank' && fuseKind(x, y) === 'merge').map((y) => [x, y]))[0]
    game.collection.push({ uid: 'cA', id: a.id, level: 3, xp: 0 }, { uid: 'cB', id: b.id, level: 2, xp: 0 })
    return [a, b].map(({ id, element, role, appearance }) => ({ id, element, role, appearance }))
  })
  expect(mothers[0].id).toMatch(/^e:uabc:/)
  await goFusion(page)
  const cells = page.locator('.fcell')
  await cells.nth(2).dispatchEvent('click')
  await cells.last().dispatchEvent('click')
  await expect(page.locator('.prev-info')).toBeVisible()
  await page.locator('.row-btns .btn').last().dispatchEvent('click')
  await expect.poll(async () => (await loaded(page)).length).toBe(3)
  const child = await page.evaluate(async () => {
    const { game } = await import('/src/game/state.js')
    const { makeCritter } = await import('/src/critter/forge.js')
    return makeCritter(game.collection[2].id)
  })
  expect(child.id.split(':')).toHaveLength(12)
  expect(child).toMatchObject({ role: mothers[0].role, appearance: mothers[0].appearance })
  expect(child.element.split(/[+.]/).sort()).toEqual([mothers[0].element, mothers[1].element].sort())
  expect(errors).toEqual([])
})
