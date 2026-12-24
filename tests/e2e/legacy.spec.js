import { test, expect } from '@playwright/test'

// Una partida guardada con las claves en español (antes del 2026-12-23) carga entera.
test('una partida vieja carga y se usa en todas las pestañas', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    if (window !== window.top) return   // también corre en los iframes, que aquí no cargan
    localStorage.clear()
    localStorage.setItem('critters.tut.equipo:seen:tm-bench', '1')
    localStorage.setItem('critters.save', JSON.stringify({
      collection: [
        { uid: 'u1', id: 'g:s7:fuego.agua+planta:peleador:3:1:1:20:0:0:-14:1', level: 4, xp: 0, rol: 'defensa', target: 'rematador' },
        { uid: 'u2', id: 'g:agua:tanque:2:0:-1:3:1:1:0:0', level: 2, xp: 0, rol: 'soporte' },
      ],
      wallet: { coins: 10, frags: 1 },
      lineups: [{ id: 'l1', name: 'A', team: ['u1', null, null, null, 'u2', null, null, null, null] }],
      activeLineup: 'l1', seed: 'uabc', cleared: ['core'], stars: { core: 2 },
    }))
  })
  await page.goto('/')
  await expect(page.locator('.tabs')).toBeVisible()
  const got = await page.evaluate(async () => (await import('/src/game/state.js')).game.collection.map((c) => [c.id, c.actionRole, c.target, 'rol' in c]))
  expect(got).toEqual([
    ['g:s7:fire.water+plant:bruiser:3:1:1:20:0:0:-14:1', 'defender', 'finisher', false],
    ['g:agua:tanque:2:0:-1:3:1:1:0:0', 'support', undefined, false],
  ])
  // el paso del tutorial ya visto no se repite: su marca pasa a la clave nueva
  await expect.poll(() => page.evaluate(() => [localStorage.getItem('critters.tut.team:seen:tm-bench'), localStorage.getItem('critters.tut.equipo:seen:tm-bench')])).toEqual(['1', null])
  for (const tab of ['team', 'collection', 'fusion', 'campaign']) {
    // directo al botón: si hay un tutorial abierto, el clic normal lo recibe él
    await page.getByTestId(`tab-${tab}`).dispatchEvent('click')
    await expect(page.getByTestId(`tab-${tab}`)).toHaveClass(/on/)
  }
  expect(errors).toEqual([])
})
