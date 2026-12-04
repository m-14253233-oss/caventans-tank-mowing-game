import { createServer } from 'node:http'
import { readFile, mkdir, rm, stat } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outFile = path.join(root, 'public/video/vip-ad.mp4')
const temp = '/tmp/neongarage-vip-ad-frames'
const fps = 30
const frameCount = 15 * fps
const files = {
  '/': [path.join(root, 'scripts/vip-ad-render.html'), 'text/html; charset=utf-8'],
  '/vip-ad-background.png': [path.join(root, 'public/video/vip-ad-background.png'), 'image/png'],
  '/font-regular.woff2': [path.join(root, 'public/fonts/ManusCC0SansCJKSC-Regular.woff2'), 'font/woff2'],
  '/font-bold.ttf': [path.join(root, 'public/fonts/ManusCC0-Bold.ttf'), 'font/ttf'],
}
const server = createServer(async (req, res) => {
  const entry = files[new URL(req.url, 'http://localhost').pathname]
  if (!entry) { res.writeHead(404); res.end('not found'); return }
  try { const body = await readFile(entry[0]); res.writeHead(200, { 'content-type': entry[1], 'cache-control': 'no-store' }); res.end(body) }
  catch { res.writeHead(500); res.end('asset read failed') }
})
function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit', ...opts })
    child.on('error', reject)
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${cmd} exited with ${code}`)))
  })
}
let browser
try {
  await rm(temp, { recursive: true, force: true })
  await mkdir(temp, { recursive: true })
  await mkdir(path.dirname(outFile), { recursive: true })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' })
  await page.evaluate(() => window.ready)
  for (let frame = 0; frame < frameCount; frame++) {
    const time = frame / fps
    await page.evaluate(t => window.renderAt(t), time)
    await page.screenshot({ path: path.join(temp, `frame-${String(frame).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88 })
    if ((frame + 1) % 90 === 0) console.log(`[vip-ad] rendered ${Math.round((frame + 1) / frameCount * 100)}% (${frame + 1}/${frameCount})`)
  }
  await browser.close(); browser = undefined
  const audio = path.join(temp, 'audio.wav')
  await run('python3', [path.join(root, 'scripts/make-vip-ad-audio.py'), audio])
  await run('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y', '-framerate', String(fps), '-i', path.join(temp, 'frame-%04d.jpg'), '-i', audio,
    '-map', '0:v:0', '-map', '1:a:0', '-t', '15', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(fps),
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', outFile])
  const result = await stat(outFile)
  console.log(`[vip-ad] created ${outFile} (${(result.size / 1_000_000).toFixed(2)} MB)`)
} finally {
  if (browser) await browser.close()
  await new Promise(resolve => server.close(resolve))
  await rm(temp, { recursive: true, force: true })
}
