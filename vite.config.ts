import { manusGameTuning } from './scripts/manus-tuning/vite.mjs'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import bootstrap from './public/multiplayer/bootstrap.json' with { type: 'json' }
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve as resolvePath } from 'node:path'

const ENDPOINT = /^wss:\/\/[^/@?#:]+(:[0-9]+)?\/ws$|^ws:\/\/(127\.0\.0\.1|localhost|\[::1\])(:[0-9]+)?\/ws$/

/**
 * Local preview only: GAME_MULTIPLAYER_SIGNALING_URL (the same name as the Godot preview) replaces
 * `signalingUrl` from public/multiplayer/bootstrap.json. Builds always ship the committed file, so a
 * loopback endpoint never reaches a published game.
 */
function multiplayerBootstrap(signalingUrl: string | undefined): Plugin {
  return {
    name: 'multiplayer-bootstrap',
    apply: 'serve',
    configureServer(server) {
      if (!signalingUrl) return
      if (!ENDPOINT.test(signalingUrl)) throw new Error('GAME_MULTIPLAYER_SIGNALING_URL must be wss://<host>/ws or ws://127.0.0.1:<port>/ws')
      const body = JSON.stringify({ ...bootstrap, signalingUrl })
      server.middlewares.use('/multiplayer/bootstrap.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(body)
      })
    },
  }
}

function deploymentBootstrap(signalingUrl: string | undefined): Plugin {
  return {
    name: 'deployment-multiplayer-bootstrap',
    apply: 'build',
    async closeBundle() {
      if (!signalingUrl) return
      if (!/^wss:\/\/[^/@?#:]+(:[0-9]+)?\/ws$/.test(signalingUrl)) {
        throw new Error('GAME_MULTIPLAYER_SIGNALING_URL must be wss://<host>/ws')
      }
      const directory = resolvePath(process.cwd(), 'dist/multiplayer')
      await mkdir(directory, { recursive: true })
      await writeFile(
        resolvePath(directory, 'bootstrap.json'),
        `${JSON.stringify({ ...bootstrap, signalingUrl }, null, 2)}\n`,
        'utf8',
      )
    },
  }
}

// Relative base keeps production output portable; the Session owns preview HOST/PORT.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['HOST', 'PORT', 'GAME_MULTIPLAYER_', 'GITHUB_PAGES'])
  const port = Number(env.PORT ?? 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT')
  return {
    base: env.GITHUB_PAGES === 'true' ? '/caventans-tank-mowing-game/' : './',
    plugins: [
      manusGameTuning(),
      multiplayerBootstrap(env.GAME_MULTIPLAYER_SIGNALING_URL),
      deploymentBootstrap(env.GAME_MULTIPLAYER_SIGNALING_URL),
    ],
    server: {
      host: env.HOST ?? '127.0.0.1', port, strictPort: true,
      allowedHosts: ['.manuspre.computer', '.manus.computer', '.manus-asia.computer', '.manuscomputer.ai', '.manusvm.computer', 'localhost', '127.0.0.1'],
    },
    build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 4600, sourcemap: false },
    test: { environment: 'node', include: ['tests/**/*.test.{ts,mjs}'] },
  }
})
