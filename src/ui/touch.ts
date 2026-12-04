import type { Input } from '../engine/input'

/**
 * 手机触控：左下角固定摇杆控制油门与转向，右下角三个按钮分别开火、冲刺、技能。
 * 第一次触摸屏幕后自动切换到触控提示。
 */
export class TouchControls {
  private stickId: number | null = null
  private readonly knob: HTMLElement
  private readonly zone: HTMLElement
  private readonly radius: number

  constructor(
    root: HTMLElement,
    private readonly input: Input,
    private readonly active: () => boolean,
    private readonly onButtonPress: (action: 'jump' | 'sprint' | 'interact') => void = () => {},
  ) {
    this.zone = root.querySelector<HTMLElement>('.stick-zone')!
    this.knob = this.zone.querySelector<HTMLElement>('.stick-knob')!
    this.radius = this.zone.clientWidth * 0.37
    const enable = () => document.body.classList.add('has-touch')
    if (matchMedia('(pointer: coarse)').matches) enable()
    window.addEventListener('touchstart', enable, { once: true, passive: true })
    window.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') {
        this.input.method = 'touch'
        enable()
      }
    }, { capture: true })

    const center = () => {
      const rect = this.zone.getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    }
    this.zone.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && !this.active()) return
      if (this.stickId !== null) return
      e.preventDefault()
      this.stickId = e.pointerId
      this.zone.classList.add('is-active')
      this.zone.setPointerCapture?.(e.pointerId)
      this.track(e)
    })
    this.zone.addEventListener('pointermove', e => {
      if (e.pointerId !== this.stickId) return
      e.preventDefault()
      this.track(e)
    })
    const end = (e: PointerEvent) => {
      if (e.pointerId !== this.stickId) return
      this.stickId = null
      this.zone.classList.remove('is-active')
      this.knob.style.transform = ''
      this.input.setTouchMove(0, 0)
    }
    this.zone.addEventListener('pointerup', end)
    this.zone.addEventListener('pointercancel', end)
    this.zone.addEventListener('pointerleave', end)

    for (const button of root.querySelectorAll<HTMLElement>('.touch-btn[data-touch]')) {
      const action = button.dataset.touch as 'jump' | 'sprint' | 'interact'
      const down = (e: PointerEvent) => {
        e.preventDefault()
        button.classList.add('is-down')
        this.input.setTouchButton(action, true)
        this.onButtonPress(action)
      }
      const up = (e: PointerEvent) => {
        e.preventDefault()
        button.classList.remove('is-down')
        this.input.setTouchButton(action, false)
      }
      button.addEventListener('pointerdown', down)
      button.addEventListener('pointerup', up)
      button.addEventListener('pointercancel', up)
      button.addEventListener('pointerleave', up)
    }
    void center
  }

  private track(e: PointerEvent): void {
    const rect = this.zone.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > this.radius) {
      dx = (dx / len) * this.radius
      dy = (dy / len) * this.radius
    }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`
    this.input.setTouchMove(dx / this.radius, -dy / this.radius)
  }
}
