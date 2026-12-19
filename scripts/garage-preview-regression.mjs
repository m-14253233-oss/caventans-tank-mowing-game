// Focused browser regression for the interactive garage preview.
// Usage: pnpm test:garage-preview
// Cross-engine: BROWSER=firefox pnpm test:garage-preview, or BROWSER=webkit ...
// Unsupported-WebGL path: WEBGL_DISABLED=1 pnpm test:garage-preview
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const BASE = process.env.GARAGE_TEST_URL ?? 'http://127.0.0.1:3000/'
const browserName = process.env.BROWSER ?? 'chromium'
const disableWebGL = process.env.WEBGL_DISABLED === '1'
const isMobile = browserName === 'chromium' && !disableWebGL && process.env.MOBILE !== '0'
const engines = { chromium, firefox, webkit }
const engine = engines[browserName]
assert.ok(engine, `Unknown BROWSER=${browserName}; expected chromium, firefox, or webkit`)

const launchOptions = browserName === 'chromium'
  ? { headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-webgl'] }
  : { headless: true }
const browser = await engine.launch(launchOptions)
const context = await browser.newContext({
  viewport: isMobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  isMobile,
  hasTouch: isMobile,
})
const page = await context.newPage()
const pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))

try {
  if (disableWebGL) {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null
        return original.call(this, type, ...args)
      }
    })
  }

  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 30_000 })

  if (disableWebGL) {
    await page.waitForSelector('#ui .fatal', { timeout: 15_000 })
    const fallback = (await page.locator('#ui .fatal').innerText()).trim()
    assert.match(fallback, /游戏启动失败/)
    console.log(JSON.stringify({ browser: browserName, webgl: 'disabled by test', fallback: 'visible fatal message', ok: true }))
  } else {
    await page.waitForFunction(() => document.querySelector('#ui')?.dataset.active === 'title' && window.__game, null, { timeout: 30_000 })
    const initial = await page.evaluate(() => {
      const canvas = document.querySelector('#game')
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
      return { canvas: [canvas.width, canvas.height], glVersion: gl?.getParameter(gl.VERSION) ?? null, lost: gl?.isContextLost() ?? true }
    })
    assert.ok(initial.canvas[0] > 0 && initial.canvas[1] > 0, 'WebGL canvas must have non-zero dimensions')
    assert.ok(initial.glVersion && !initial.lost, `WebGL context must be active; got ${initial.glVersion}`)

    await page.evaluate(() => {
      const game = window.__game
      game.save.update({
        owned: ['anvil', 'abyss'], selected: 'abyss', coins: 9876,
        language: 'ja-JP', vip: false, vipUntil: 0,
      })
      game.ui.viewId = 'abyss'
      game.ui.show('garage')
    })
    await page.locator('.car-item[data-id="abyss"]').click()
    const stage = page.locator('.garage-stage')
    const stageBounds = await stage.boundingBox()
    assert.ok(stageBounds && stageBounds.width > 0 && stageBounds.height > 0, 'Garage preview stage must be visible')

    const controlCount = await stage.locator('[data-preview-action]').count()
    assert.equal(controlCount, 3, 'Garage preview must expose spin and zoom controls')
    assert.equal(await page.locator('[data-custom-paint]').count(), 0, 'Custom paint must remain VIP-only')

    await page.evaluate(() => {
      const game = window.__game
      game.save.update({ vip: true, vipUntil: Date.now() + 86_400_000 })
      game.ui.show('garage')
    })
    const paintPicker = page.locator('[data-custom-paint]')
    assert.equal(await paintPicker.count(), 1, 'Active VIP must see one custom paint picker')
    await paintPicker.evaluate(el => {
      el.value = '#ff22aa'
      el.dispatchEvent(new Event('change', { bubbles: true }))
    })
    const savedRaw = await page.evaluate(() => JSON.parse(localStorage.getItem('neon_hunt.save.v2')))
    assert.equal(savedRaw.custom.abyss.paint, '#ff22aa', 'Paint change must immediately persist to localStorage')

    const gestures = { drag: 'not-run', pinch: 'not-run', zoomTap: 'not-run' }
    if (isMobile) {
      const cdp = await context.newCDPSession(page)
      const point = (id, x, y) => ({ id, x, y, radiusX: 3, radiusY: 3, force: 1 })
      const sendTouch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })

      // One-finger touch drag must update the garage orbit target.
      const box = await stage.boundingBox()
      const x = box.x + box.width / 2, y = box.y + box.height / 2
      const yawBefore = await page.evaluate(() => window.__game.garage.targetYaw)
      await sendTouch('touchStart', [point(1, x, y)])
      await sendTouch('touchMove', [point(1, x + 54, y + 16)])
      await sendTouch('touchEnd', [])
      const yawAfter = await page.evaluate(() => window.__game.garage.targetYaw)
      assert.notEqual(yawAfter, yawBefore, 'Touch drag must rotate the car preview')
      gestures.drag = 'pass'

      // Two-finger pinch-out should move the camera closer and pause auto-rotation.
      const spin = stage.locator('[data-preview-action="spin"]')
      if (await spin.getAttribute('aria-pressed') !== 'true') await spin.click()
      const radiusBefore = await page.evaluate(() => window.__game.garage.cameraRadius)
      await sendTouch('touchStart', [point(2, x - 26, y), point(3, x + 26, y)])
      await sendTouch('touchMove', [point(2, x - 42, y), point(3, x + 42, y)])
      await sendTouch('touchEnd', [])
      await page.waitForTimeout(80)
      const radiusAfter = await page.evaluate(() => window.__game.garage.cameraRadius)
      assert.ok(radiusAfter < radiusBefore, `Pinch-out should zoom in (${radiusBefore} -> ${radiusAfter})`)
      assert.equal(await spin.getAttribute('aria-pressed'), 'false', 'Pinch must pause auto-rotation')
      gestures.pinch = 'pass'

      // A real touchscreen tap on the zoom button must also adjust distance.
      const zoomIn = stage.locator('[data-preview-action="zoom-in"]')
      const zoomBox = await zoomIn.boundingBox()
      const tapRadiusBefore = await page.evaluate(() => window.__game.garage.cameraRadius)
      await page.touchscreen.tap(zoomBox.x + zoomBox.width / 2, zoomBox.y + zoomBox.height / 2)
      const tapRadiusAfter = await page.evaluate(() => window.__game.garage.cameraRadius)
      assert.ok(tapRadiusAfter < tapRadiusBefore, 'Touching the zoom-in control must zoom the preview')
      gestures.zoomTap = 'pass'
      await cdp.detach()
    } else {
      // Cross-engine desktop interaction check; browser binaries without touch emulation still exercise the controls.
      await stage.locator('[data-preview-action="zoom-in"]').click()
      assert.equal(await stage.locator('[data-preview-action="spin"]').getAttribute('aria-pressed'), 'false')
      gestures.zoomTap = 'pass'
    }

    // Reload through a new page lifecycle and verify the versioned save is restored.
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 })
    await page.waitForFunction(() => document.querySelector('#ui')?.dataset.active === 'title' && window.__game, null, { timeout: 30_000 })
    const restored = await page.evaluate(() => ({
      paint: window.__game.save.data.custom.abyss.paint,
      selected: window.__game.save.data.selected,
      owned: window.__game.save.data.owned,
      coins: window.__game.save.data.coins,
      language: window.__game.save.data.language,
      vipUntil: window.__game.save.data.vipUntil,
    }))
    assert.deepEqual({ paint: restored.paint, selected: restored.selected, coins: restored.coins, language: restored.language }, {
      paint: '#ff22aa', selected: 'abyss', coins: 9876, language: 'ja-JP',
    })
    assert.ok(restored.owned.includes('abyss') && restored.vipUntil > Date.now(), 'Owned vehicle and VIP entitlement must persist')
    assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join('; ')}`)
    console.log(JSON.stringify({ browser: browserName, viewport: isMobile ? '390x844 touch' : '1280x800', initial, garage: 'visible', customPaint: 'VIP-only and round-tripped', gestures, restored: 'pass', pageErrors, ok: true }, null, 2))
  }
} finally {
  await context.close().catch(() => {})
  await browser.close().catch(() => {})
}
