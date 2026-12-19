import type { Input } from '../engine/input'

/**
 * 手机触控：左下角固定摇杆控制油门与转向，右下角三个按钮分别开火、冲刺、技能。
 * 第一次触摸屏幕后自动切换到触控提示。
 */
export class TouchControls {
  private stickId: number | null = null
  private readonly knob: HTMLElement
  private readonly zone: HTMLElement

  constructor(
    root: HTMLElement,
    private readonly input: Input,
    private readonly active: () => boolean,
    private readonly onButtonPress: (action: 'jump' | 'sprint' | 'interact') => void = () => {},
  ) {
    this.zone = root.querySelector<HTMLElement>('.stick-zone')!
    this.knob = this.zone.querySelector<HTMLElement>('.stick-knob')!
    const enable = () => document.body.classList.add('has-touch')
    if (matchMedia('(pointer: coarse)').matches) enable()
    window.addEventListener('touchstart', enable, { once: true, passive: true })
    window.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') {
        this.input.method = 'touch'
        enable()
      }
    }, { capture: true })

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
        if (button.dataset.pointerId !== undefined) return
        button.dataset.pointerId = String(e.pointerId)
        button.setPointerCapture?.(e.pointerId)
        button.classList.add('is-down')
        this.input.setTouchButton(action, true)
        this.onButtonPress(action)
      }
      const up = (e: PointerEvent) => {
        if (button.dataset.pointerId !== String(e.pointerId)) return
        e.preventDefault()
        delete button.dataset.pointerId
        button.classList.remove('is-down')
        this.input.setTouchButton(action, false)
      }
      button.addEventListener('pointerdown', down)
      button.addEventListener('pointerup', up)
      button.addEventListener('pointercancel', up)
      button.addEventListener('lostpointercapture', up as EventListener)
    }
  }

  private track(e: PointerEvent): void {
    const rect = this.zone.getBoundingClientRect()
    // The joystick is hidden on the title screen, so its dimensions are zero when
    // TouchControls is constructed. Read the live size after the HUD becomes visible.
    const radius = Math.max(1, Math.min(rect.width, rect.height) * 0.37)
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    let dx = e.clientX - cx
    let dy = e.clientY - cy
    const len = Math.hypot(dx, dy)
    if (len > radius) {
      dx = (dx / len) * radius
      dy = (dy / len) * radius
    }
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`
    this.input.setTouchMove(dx / radius, -dy / radius)
  }
}
