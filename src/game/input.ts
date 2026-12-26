import '../ui/controls.css'

const icons = {
  jump: 'M11 2h2v2h2v2h2v2h2v2h2v3h-3v-2h-2V9h-2v8h-4V9H8v2H6v2H3v-3h2V8h2V6h2V4h2zM10 19h4v2h-4z',
  light: 'M11 1h2v5h2v3h3v2h5v2h-5v2h-3v3h-2v5h-2v-5H9v-3H6v-2H1v-2h5V9h3V6h2zM3 3h2v2H3zM19 3h2v2h-2zM3 19h2v2H3zM19 19h2v2h-2z',
  hand: 'M3 11h2v2h2V5h2v6h1V2h2v9h1V4h2v8h1V7h2v10h-2v3h-2v2H9v-2H7v-3H5v-2H3z'
}
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE'])
const radius = 34
const dragThreshold = 16

function action(name: string, icon: string) {
  return `<button class="action ${name}" aria-label="${name}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>
  </button>`
}

export class Input {
  private panel = document.createElement('div')
  private stick: HTMLElement
  private orb: HTMLButtonElement
  private pressed = new Set<string>()
  private touches = new Map<string, PointerEvent>()
  private x = 0
  private z = 0
  private aimX = 0
  private aimZ = 0
  private jump = false
  private release = false
  private targetStart?: PointerEvent
  private tap?: {x:number,y:number}

  constructor(root: HTMLElement) {
    this.panel.className = 'controls'
    this.panel.innerHTML = `<div class="move-zone"><i hidden></i></div>
      ${action('Jump', icons.jump)}${action('Light', icons.light)}`
    this.stick = this.panel.querySelector('i')!
    this.orb = this.panel.querySelector('.Light')!
    root.append(this.panel)
    this.enabled = true
    // A stationary tap may target a stone on either half of the scene. A stick
    // drag stays a drag even when the thumb returns to its starting point.
    const scene=(e:PointerEvent)=>e.target===root || e.target===this.stick.parentElement
    root.addEventListener('pointerdown', e => {
      if (this.enabled && scene(e) && e.button===0) this.targetStart=e
    })
    root.addEventListener('pointermove', e => {
      const start=this.targetStart
      if(start?.pointerId===e.pointerId &&
        Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>=dragThreshold)
        this.targetStart=undefined
    })
    root.addEventListener('pointerup', e => {
      const start=this.targetStart
      if (start?.pointerId!==e.pointerId) return
      this.targetStart=undefined
      if (this.enabled && scene(e) && e.timeStamp-start.timeStamp<420 &&
          Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<dragThreshold)
        this.tap={x:e.clientX,y:e.clientY}
    })
    root.addEventListener('pointercancel',()=>{this.targetStart=undefined})
    for (const control of this.panel.querySelectorAll<HTMLElement>(':scope > *')) {
      const name = control.getAttribute('aria-label') || 'Move'
      control.addEventListener('pointerdown', e => {
        if (!this.enabled || e.button !== 0 || this.touches.has(name)) return
        e.preventDefault()
        control.setPointerCapture(e.pointerId)
        this.touches.set(name, e)
        control.classList.add('held')
        if (name === 'Jump') this.jump = true
        if (name === 'Move') {
          this.stick.hidden = false
          this.stick.style.left = e.clientX + 'px'
          this.stick.style.top = e.clientY + 'px'
        }
      })
      control.addEventListener('pointermove', e => {
        const start = this.touches.get(name)
        if (!start || start.pointerId !== e.pointerId) return
        const dx = e.clientX - start.clientX, dz = e.clientY - start.clientY
        const length = Math.hypot(dx,dz)
        if (name === 'Move') {
          this.x = dx / Math.max(length, radius)
          this.z = dz / Math.max(length, radius)
          this.stick.style.setProperty('--dx', this.x * radius + 'px')
          this.stick.style.setProperty('--dz', this.z * radius + 'px')
        } else if (name === 'Light') {
          this.aimX = length > dragThreshold ? dx / length : 0
          this.aimZ = length > dragThreshold ? dz / length : 0
        }
      })
      const end = (e: PointerEvent) => {
        if (this.touches.get(name)?.pointerId !== e.pointerId) return
        this.touches.delete(name)
        control.classList.remove('held')
        if (name === 'Move') {
          this.x = this.z = 0
          this.stick.hidden = true
          this.stick.removeAttribute('style')
        }
        if (name === 'Light') {
          this.release = e.type === 'pointerup'
          if (!this.release) this.aimX = this.aimZ = 0
        }
      }
      control.addEventListener('pointerup', end)
      control.addEventListener('pointercancel', end)
      control.addEventListener('lostpointercapture', end)
      control.addEventListener('click', e => {
        if (e.detail !== 0) return
        if (name === 'Jump') this.jump = true
        if (name === 'Light') this.release = true
      })
    }
    window.addEventListener('keydown', e => {
      if (!this.enabled || !keys.has(e.code) || e.altKey || e.metaKey || e.ctrlKey ||
        (e.target instanceof HTMLElement && e.target.closest('button,input,textarea,dialog,[contenteditable]'))) return
      e.preventDefault()
      if (e.repeat) return
      this.pressed.add(e.code)
      if (e.code === 'Space') this.jump = true
    })
    window.addEventListener('keyup', e => {
      if (this.pressed.delete(e.code) && e.code === 'KeyE') this.release = true
    })
    window.addEventListener('blur', () => this.reset())
    document.addEventListener('visibilitychange', () => this.reset())
  }

  get enabled() { return !this.panel.hidden }
  set enabled(value: boolean) {
    this.panel.hidden = !value
    if (!value) this.reset()
  }

  hand(value: boolean) {
    const icon = value ? icons.hand : icons.light
    const path = this.orb.querySelector('path')!
    if (path.getAttribute('d') !== icon) path.setAttribute('d', icon)
  }

  reset() {
    this.touches.clear()
    this.tap=this.targetStart=undefined
    this.pressed.clear()
    this.stick.hidden = true
    this.stick.removeAttribute('style')
    this.panel.querySelectorAll('.held').forEach(el => el.classList.remove('held'))
    this.x = this.z = this.aimX = this.aimZ = 0
    this.jump = this.release = false
  }

  read() {
    const key = (a: string,b: string) => Number(this.pressed.has(a) || this.pressed.has(b))
    const x = this.x + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft')
    const z = this.z + key('KeyS','ArrowDown') - key('KeyW','ArrowUp')
    const length = Math.max(1, Math.hypot(x,z))
    const light = this.touches.has('Light') || this.pressed.has('KeyE')
    const result = {x:x/length,z:z/length, jump:this.jump,light,release:this.release,aimX:this.aimX,aimZ:this.aimZ,
      ...(this.tap && {tap:this.tap})}
    this.tap=undefined
    this.jump = this.release = false
    if (!light) this.aimX = this.aimZ = 0
    return result
  }
}
