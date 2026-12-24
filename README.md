# Critters — Dotrino

Juego de **monstruos coleccionables** con arena de batalla **automática y
determinista**: armas tu alineación, defines el rol de cada criatura
(atacante / defensa / soporte) y su prioridad de objetivo, y las peleas se
resuelven solas. Gana la estrategia, no los reflejos.

PWA instalable. Se juega sin conexión; solo las imágenes 3D y los avisos la necesitan. Bilingüe (es/en).

## Características

- **9 rarezas** según el número de partes de la criatura, con elementos que se
  combinan y se acumulan.
- **Fusión** para evolucionar criaturas.
- **Rejilla de combate** de 3×3 con hasta 3 criaturas, y varias alineaciones
  guardadas: la posición importa (la columna central es la más
  protegida); se arrastra del banco a la casilla y entre casillas.
- **Campaña por anillos** con progresión por estrellas (§12 de las convenciones).
- **Imágenes 3D bajo demanda**: cada criatura se dibuja en el aparato (SVG) y su
  versión 3D se pide a `render.dotrino.com`; mientras llega se ve el dibujo.
- **Invitar amigos** da monedas y estrellas.
- Progreso en `@dotrino/store`; identidad y reputación del ecosistema.
- Sin anuncios, sin cookies, sin rastreo, sin cuentas.

## Stack

Vite + Vue 3, con el service worker escrito a mano (`public/sw.js`) y tipos en
JSDoc comprobados con `vue-tsc`. Pilares del ecosistema: `@dotrino/identity`,
`@dotrino/store`, `@dotrino/proxy-client`, `@dotrino/reputation`,
`@dotrino/topbar`, `@dotrino/nav`, `@dotrino/notifications`,
`@dotrino/tutorial`, `@dotrino/install`, `@dotrino/support`, `@dotrino/theme`,
`@dotrino/prerender`.

## Desarrollo

```sh
npm install
npm run dev          # http://localhost:3400
npm run build        # → dist/
npm test             # vitest
npm run test:e2e     # playwright
npm run type-check
```

`_balance.mjs` es el banco de pruebas del balance: simula miles de combates y
reporta porcentajes de victoria por rareza, nivel y anillo.

## Claves guardadas

El elemento y el rol van dentro del id de una criatura fusionada. Hasta el
2026-12-23 esas claves estaban en español: `src/critter/legacy.js` pasa a inglés
las partidas viejas al cargarlas, y le sigue hablando en español al servicio de
render (`tools/lambda`), que guarda sus imágenes por ese id.

Los campos del id van separados por `:`, así que la semilla no puede llevarlo:
`genomeId` lo cambia por `.`. Antes, reforzar una criatura capturada daba una hija
con otro elemento y otro rol. Esas hijas se recuperan al cargar la partida. Si
después se volvieron a fusionar, el id nuevo ya no dice qué eran: se quedan como están.
La partida tal como estaba antes de todo esto queda copiada en el aparato
(`critters.save.before-2026-12-23`), por si hay que deshacerlo.

## Deploy

Un push a `main` en la forja de Dotrino corre `type-check`, construye `dist/` y lo
publica en S3 + CloudFront bajo **`https://critters.dotrino.com/`**.

## Privacidad

El combate se resuelve en tu navegador y tu progreso vive en tu almacén
(`@dotrino/store`). Al servicio de imágenes 3D solo le llega el id de la criatura:
su semilla, su elemento, su rol y su forma. Analítica cookieless autohospedada (GoatCounter), agregada y
sin datos personales.

## Licencia

MIT — © Dotrino
