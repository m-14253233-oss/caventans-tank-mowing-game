// End-to-end smoke test for the running dev stack.
//   1. terminal A: cd server && pnpm install && PORT=8787 ALLOWED_ORIGINS=http://127.0.0.1:3000 node authoritative_server.mjs
//   2. terminal B: GAME_MULTIPLAYER_SIGNALING_URL=ws://127.0.0.1:8787/ws PORT=3000 HOST=0.0.0.0 pnpm dev
//   3. pnpm smoke
// Checks the Chinese menus, the garage, a solo battle and a two-client online room. Fails on any
// console error and writes screenshots to ./shots/.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

const BASE = process.env.SMOKE_URL ?? 'http://127.0.0.1:3000'
const out = process.env.SHOTS_DIR ?? 'shots'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] })
const errors = []
let failed = false

async function fail(message) {
  console.error(`smoke: FAIL — ${message}`)
  failed = true
}

const waitScreen = (page, screen, timeout = 30_000) =>
  page.waitForFunction(name => document.querySelector('#ui')?.dataset.active === name, screen, { timeout, polling: 250 })
const waitFor = (page, fn, arg, timeout = 30_000) =>
  page.waitForFunction(fn, arg, { timeout, polling: 250 })

function watch(page, label) {
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`[${label}] ${message.text()}`)
  })
  page.on('pageerror', error => errors.push(`[${label}] ${error.message}`))
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  watch(page, 'solo')
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await waitScreen(page, 'title', 20_000)
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${out}/01-title.png` })

  const coins = await page.locator('.topbar .coin-chip b').innerText()
  if (!coins.trim()) await fail('coin balance is empty on the title screen')

  await page.click('.screen-title [data-action="go"][data-id="bestiary"]')
  await waitScreen(page, 'bestiary')
  const monsters = await page.locator('.monster-card').count()
  if (monsters !== 6) await fail(`expected 6 monsters in the bestiary, got ${monsters}`)
  await page.screenshot({ path: `${out}/02-bestiary.png` })
  await page.click('.screen-bestiary [data-action="go"][data-id="title"]')
  await waitScreen(page, 'title')

  await page.click('[data-action="go"][data-id="garage"]')
  await waitScreen(page, 'garage')
  await page.waitForTimeout(900)
  const cars = await page.locator('.car-item').count()
  if (cars < 8) await fail(`expected 8 cars in the garage, got ${cars}`)
  await page.screenshot({ path: `${out}/02-garage.png` })

  await page.click('[data-action="upgrade"] >> nth=0')
  await page.waitForTimeout(300)

  await page.click('.car-panel [data-action="go"][data-id="levels"]')
  await waitScreen(page, 'levels')
  await page.screenshot({ path: `${out}/03-levels.png` })

  await page.click('.level-card >> nth=0')
  await waitScreen(page, 'hud')
  await page.keyboard.down('KeyW')
  await page.keyboard.down('Space')
  await page.waitForTimeout(2600)
  await page.screenshot({ path: `${out}/04-battle.png` })
  await page.keyboard.up('KeyW')
  await page.keyboard.up('Space')
  const hp = await page.locator('[data-slot="hp-text"]').innerText()
  if (!/\d+\s*\/\s*\d+/.test(hp)) await fail(`HP slot not updating: ${hp}`)

  await page.click('.hud-topright [data-action="pause"]')
  await page.waitForTimeout(300)
  await page.click('[data-action="quit"]')
  await waitScreen(page, 'garage')
  await page.click('.screen-garage [data-action="go"][data-id="title"]')
  await page.close()

  // ─── 联机 ────────────────────────────────────────────────────────────────
  console.log('stage: solo done', page.url())
  const host = await context.newPage()
  watch(host, 'host')
  await host.goto(BASE, { waitUntil: 'networkidle' })
  await host.bringToFront()
  await waitScreen(host, 'title')
  await host.click('[data-action="go"][data-id="online"]')
  await waitScreen(host, 'online')
  await host.click('[data-action="create-room"]')
  await waitFor(host, () => Boolean(document.querySelector('.lobby .room-code')), null, 15_000)
  const room = (await host.locator('.room-code').innerText()).trim()
  await host.screenshot({ path: `${out}/05-lobby.png` })

  console.log('stage: host lobby', room, 'solo now', page.url(), 'host', host.url())
  const guestContext = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const guest = await guestContext.newPage()
  watch(guest, 'guest')
  await guest.bringToFront()
  await guest.goto(`${BASE}/?room=${room}`, { waitUntil: 'networkidle' })
  console.log('stage: guest goto done')
  await waitScreen(guest, 'title')
  console.log('stage: guest title')
  await guest.click('[data-action="go"][data-id="online"]')
  await waitFor(guest, () => Boolean(document.querySelector('.lobby .room-code')), null, 15_000)
  await guest.waitForTimeout(800)
  await host.waitForTimeout(500)
  const seats = await host.locator('.lobby-seat.is-on').count()
  if (seats < 2) await fail(`expected 2 connected lobby seats, got ${seats}`)
  await host.screenshot({ path: `${out}/06-lobby-two.png` })

  await host.click('[data-action="start-online"]')
  await waitScreen(host, 'hud', 15_000)
  await waitScreen(guest, 'hud', 15_000)
  await host.keyboard.down('KeyW')
  await host.keyboard.down('Space')
  await guest.keyboard.down('KeyA')
  await guest.keyboard.down('Space')
  await host.waitForTimeout(3500)
  await host.screenshot({ path: `${out}/07-online.png` })
  await host.keyboard.up('KeyW')
  await host.keyboard.up('Space')
  await guest.keyboard.up('KeyA')
  await guest.keyboard.up('Space')
  const onlinePanel = await host.locator('.hud-online.is-on').count()
  if (!onlinePanel) await fail('online HUD panel is not visible')
  const leaderRows = await host.locator('.leader-row').count()
  if (leaderRows < 2) await fail(`expected 2 leaderboard rows, got ${leaderRows}`)
} catch (error) {
  await fail(error instanceof Error ? error.message : String(error))
  for (const [index, context] of browser.contexts().entries()) {
    for (const [pageIndex, open] of context.pages().entries()) {
      console.error(`smoke: page ${index}-${pageIndex} ${open.url()} screen=${await open.evaluate(() => document.querySelector('#ui')?.dataset.active ?? 'none').catch(() => '?')} box=${JSON.stringify(await open.evaluate(() => { const el = document.querySelector('[data-screen="title"]'); const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return { display: cs.display, visibility: cs.visibility, opacity: cs.opacity, w: r.width, h: r.height, cls: el.className } }).catch(() => '?'))}`)
      await open.screenshot({ path: `${out}/fail-${index}-${pageIndex}.png` }).catch(() => {})
    }
  }
} finally {
  await browser.close()
}

for (const error of errors) console.error(`smoke: console ${error}`)
if (errors.length) failed = true
console.log(failed ? 'smoke: FAILED' : 'smoke: OK')
process.exit(failed ? 1 : 0)
