/**
 * Web Audio 混音器：音乐、音效与引擎循环三条总线。
 * 浏览器只允许在用户手势后播放音频，所以第一次点击/按键时调用 `unlock()`。
 * 音效由 Manus 生成并登记在项目存储中；加载失败时退回合成音，保证任何设备都有反馈。
 */
const STORAGE = '/manus-storage/public/game/sha256'
const FILES = {
  cannon: `${STORAGE}/97d97b2df6a4909b3adaf7cc8d6dd1152e25a6cb4e477902c18ddb0614c2151b.mp3`,
  laser: `${STORAGE}/4170b4e7407637ac533eec9dfa43045ce0939ed5ea2fe077c85a89d6e95b7672.mp3`,
  hit: `${STORAGE}/d21b4527d42ad7d777f5517fabc85f84af2ba24785a6b0fa6296be055d7ba42d.mp3`,
  explode: `${STORAGE}/14c466ec34c212b253a4317fed41df3e0da528a6ac7702e2debbe860fac377fe.mp3`,
  coin: `${STORAGE}/fbc0a9bcbfbad9cd27555d5be319a8d2b6f8c2e218101bc679608b88a948b182.mp3`,
  levelup: `${STORAGE}/f37a80570a35f12302ff72112bbfea7f0af116dc2cb7f0ffdb5ced6fe2889a84.mp3`,
  engine: `${STORAGE}/c16f7bf25034166f1fa5c55b7bd4b46844888aeb8f435d0760e3acaddcadd384.mp3`,
  boss: `${STORAGE}/54a7abdcaae1f6df2661d31a1ae0131ab8eb392c537a5ca1563906c9c9db7d11.mp3`,
  ui: `${STORAGE}/1bc1474ee15f6f5a100216ccccff57f9fbdf4255b39f07cfefbe420ad7beea97.mp3`,
  dash: `${STORAGE}/b0ec356c369db567ebe66129cbdfd41079c701e4c6b7eb22699e5b06d323e451.mp3`,
  hurt: `${STORAGE}/a328772cbd5a2828177530dcaa1000309856aa4857ff46b53f3f694b6cedfae8.mp3`,
  bgm: `${STORAGE}/8b5dc26efb9d9c2b40e8fa667a150d617f42bf5c9d5da916b8893f4914a0a3f4.mp3`,
} as const

export type SfxName = keyof typeof FILES | 'win' | 'lose' | 'join' | 'count' | 'go' | 'skill' | 'waveStart' | 'waveClear' | 'bossDie' | 'heavy'

type PlayOptions = { rate?: number; volume?: number; detune?: number }

export class Audio {
  readonly ctx: AudioContext
  private master: GainNode
  private musicBus: GainNode
  private sfxBus: GainNode
  private engineBus: GainNode
  private buffers = new Map<string, AudioBuffer>()
  private musicSource: AudioBufferSourceNode | null = null
  private engineSource: AudioBufferSourceNode | null = null
  private musicOn = false
  private volumes = { music: 0.55, sfx: 0.8, muted: false }
  private loading = false

  constructor() {
    this.ctx = new AudioContext()
    this.master = this.ctx.createGain()
    this.musicBus = this.ctx.createGain()
    this.sfxBus = this.ctx.createGain()
    this.engineBus = this.ctx.createGain()
    this.musicBus.connect(this.master)
    this.sfxBus.connect(this.master)
    this.engineBus.connect(this.master)
    this.master.connect(this.ctx.destination)
    this.applyVolumes()
  }

  unlock(): void {
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    void this.loadAll()
  }

  setVolumes(music: number, sfx: number, muted = false): void {
    this.volumes = { music, sfx, muted }
    this.applyVolumes()
  }

  private applyVolumes(): void {
    const t = this.ctx.currentTime
    this.musicBus.gain.setTargetAtTime(this.volumes.muted ? 0 : this.volumes.music * 0.5, t, 0.05)
    this.sfxBus.gain.setTargetAtTime(this.volumes.muted ? 0 : this.volumes.sfx * 0.9, t, 0.05)
    this.engineBus.gain.setTargetAtTime(this.volumes.muted ? 0 : this.volumes.sfx * 0.32, t, 0.08)
  }

  private async loadAll(): Promise<void> {
    if (this.loading) return
    this.loading = true
    await Promise.all(Object.entries(FILES).map(async ([key, url]) => {
      if (this.buffers.has(key)) return
      try {
        const data = await (await fetch(url)).arrayBuffer()
        const buffer = await this.ctx.decodeAudioData(data)
        this.buffers.set(key, buffer)
      } catch {
        // 离线或 CDN 不可达：该音效使用合成兜底。
      }
    }))
    this.loading = false
  }

  private async buffer(key: string): Promise<AudioBuffer | undefined> {
    if (this.buffers.has(key)) return this.buffers.get(key)
    const url = (FILES as Record<string, string>)[key]
    if (!url) return undefined
    try {
      const data = await (await fetch(url)).arrayBuffer()
      const decoded = await this.ctx.decodeAudioData(data)
      this.buffers.set(key, decoded)
      return decoded
    } catch {
      return undefined
    }
  }

  play(name: SfxName, options: PlayOptions = {}): void {
    if (this.ctx.state !== 'running' || this.volumes.muted) return
    const key = this.resolve(name)
    void this.buffer(key).then(buffer => {
      if (!buffer) {
        this.synth(name)
        return
      }
      const src = this.ctx.createBufferSource()
      src.buffer = buffer
      src.playbackRate.value = options.rate ?? 1
      if (options.detune) src.detune.value = options.detune
      const gain = this.ctx.createGain()
      gain.gain.value = options.volume ?? 1
      src.connect(gain).connect(this.sfxBus)
      src.start()
    })
  }

  private resolve(name: SfxName): string {
    const map: Partial<Record<SfxName, keyof typeof FILES>> = {
      cannon: 'cannon', laser: 'laser', hit: 'hit', explode: 'explode', coin: 'coin', levelup: 'levelup', boss: 'boss',
      ui: 'ui', dash: 'dash', hurt: 'hurt', heavy: 'cannon', win: 'levelup', lose: 'explode', join: 'coin',
      skill: 'levelup', waveStart: 'levelup', waveClear: 'coin', bossDie: 'explode',
    }
    return map[name] ?? 'coin'
  }

  /** 程序化兜底音（极短），保证没有素材时也有听觉反馈。 */
  private synth(name: SfxName): void {
    const t = this.ctx.currentTime
    const tone = (freq: number, end: number, dur: number, type: OscillatorType, vol: number, delay = 0) => {
      const o = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq, t + delay)
      o.frequency.exponentialRampToValueAtTime(Math.max(end, 20), t + delay + dur)
      g.gain.setValueAtTime(0.0001, t + delay)
      g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur)
      o.connect(g).connect(this.sfxBus)
      o.start(t + delay)
      o.stop(t + delay + dur + 0.05)
    }
    if (name === 'ui') tone(760, 820, 0.06, 'triangle', 0.14)
    else if (name === 'count') tone(520, 520, 0.12, 'triangle', 0.2)
    else if (name === 'go') tone(780, 1040, 0.22, 'triangle', 0.24)
    else if (name === 'coin') { tone(880, 1320, 0.1, 'sine', 0.18); tone(1320, 1760, 0.12, 'sine', 0.12, 0.06) }
    else if (name === 'hit') tone(180, 60, 0.1, 'square', 0.2)
    else tone(240, 80, 0.18, 'sawtooth', 0.16)
  }

  /** 背景音乐：一条循环音轨，避免重复叠加。 */
  async startMusic(): Promise<void> {
    if (this.musicOn || this.volumes.muted) return
    const buffer = await this.buffer('bgm')
    if (!buffer || this.musicOn) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.connect(this.musicBus)
    src.start()
    this.musicSource = src
    this.musicOn = true
  }

  stopMusic(): void {
    this.musicSource?.stop()
    this.musicSource?.disconnect()
    this.musicSource = null
    this.musicOn = false
  }

  /** 引擎循环：随车速改变音高与音量。 */
  async startEngine(): Promise<void> {
    if (this.engineSource) return
    const buffer = await this.buffer('engine')
    if (!buffer || this.engineSource) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.playbackRate.value = 0.9
    src.connect(this.engineBus)
    src.start()
    this.engineSource = src
  }

  setEngine(intensity: number): void {
    if (!this.engineSource) return
    const now = this.ctx.currentTime
    if (!Number.isFinite(now)) return
    // Input devices may briefly yield NaN/Infinity (for example during gamepad disconnect).
    // Sanitize invalid samples before they reach Web Audio, which rejects non-finite values.
    const value = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0
    const rate = 0.85 + value * 0.55
    if (!Number.isFinite(rate)) return
    this.engineSource.playbackRate.setTargetAtTime(rate, now, 0.12)
  }

  stopEngine(): void {
    this.engineSource?.stop()
    this.engineSource?.disconnect()
    this.engineSource = null
  }
}
