import '../ui/controls.css'
import type { Light } from './light'
import { settings } from './settings'
import { tuning } from './tuning'

const icons = {
  jump: 'M11 2h2v2h2v2h2v2h2v2h2v3h-3v-2h-2V9h-2v7h-4V9H8v2H6v2H3v-3h2V8h2V6h2V4h2zM10 18h4v2h-4zM11 21h2v2h-2z',
  light: 'M11 1h2v5h2v3h3v2h5v2h-5v2h-3v3h-2v5h-2v-5H9v-3H6v-2H1v-2h5V9h3V6h2zM3 3h2v2H3zM19 3h2v2h-2zM3 19h2v2H3zM19 19h2v2h-2z',
  hand: 'M3 11h2v2h2V5h2v6h1V2h2v9h1V4h2v8h1V7h2v10h-2v3h-2v2H9v-2H7v-3H5v-2H3z'
}
const keys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','KeyC'])
const dragThreshold = 16

function action(name: string, icon: string) {
  return `<button class="action ${name}" type="button" aria-label="${name}">
    <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges"><path d="${icon}"/></svg>
    ${name==='Light'?'<svg class="charge" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25" pathLength="100"/></svg>':''}
  </button>`
}

export class Input {
  private panel = document.createElement('div')
  private stick: HTMLElement
  private orb: HTMLButtonElement
  private pressIcon: SVGPathElement
  private pressed = new Set<string>()
  private touches = new Map<string, PointerEvent>()
  private x = 0
  private z = 0
  private aimX = 0
  private aimZ = 0
  private progress = 0
  private order=false
  private spirit:HTMLButtonElement
  private jump = false
  private release = false
  private targetStarts = new Map<number,PointerEvent>()
  private tap?: {x:number,y:number}

  constructor(private root: HTMLElement) {
    this.panel.className = 'controls'
    this.panel.innerHTML = `<div class="move-zone"><i hidden></i></div>
      ${action('Jump', icons.jump)}${action('Light', icons.light)}`
    this.panel.insertAdjacentHTML('beforeend','<button type="button" hidden class="action Companion" aria-label="Stay" aria-keyshortcuts="C">Stay</button>')
    this.spirit=this.panel.querySelector('.Companion')!
    this.stick = this.panel.querySelector('i')!
    this.orb = this.panel.querySelector('.Light')!
    this.pressIcon = this.orb.querySelector('path')!
    root.addEventListener('contextmenu',e=>{
      if(this.enabled && (e.target===root || this.panel.contains(e.target as Node)))e.preventDefault()
    })
    root.append(this.panel)
    this.enabled = true
    this.applySettings()
    // Deliberate taps target stones even with automatic aiming disabled.
    // A joystick drag stays a drag if the thumb returns to its starting point.
    const scene=(e:PointerEvent)=>e.target===root || e.target===this.stick.parentElement
    root.addEventListener('pointerdown', e => {
      if (this.enabled && scene(e) && e.button===0) this.targetStarts.set(e.pointerId,e)
    })
    root.addEventListener('pointermove', e => {
      const start=this.targetStarts.get(e.pointerId)
      if(start && Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>=dragThreshold)
        this.targetStarts.delete(e.pointerId)
    })
    root.addEventListener('pointerup', e => {
      const start=this.targetStarts.get(e.pointerId)
      if (!start) return
      this.targetStarts.delete(e.pointerId)
      if (this.enabled && scene(e) && e.timeStamp-start.timeStamp<420 &&
          Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)<dragThreshold)
        this.tap={x:e.clientX,y:e.clientY}
    })
    for(const event of ['pointercancel','lostpointercapture'] as const)
      root.addEventListener(event,e=>this.targetStarts.delete(e.pointerId))

    for (const control of this.panel.querySelectorAll<HTMLElement>(':scope > *')) {
      const name = control.getAttribute('aria-label') || 'Move'
      control.addEventListener('pointerdown', e => {
        if (!this.enabled || e.button !== 0 || this.touches.has(name)) return
        e.preventDefault()
        control.setPointerCapture(e.pointerId)
        this.touches.set(name, e)
        control.classList.add('held')
        if (name === 'Stay') this.order=true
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
          const radius = settings.size/2
          const extent = Math.max(length, radius*100/settings.sensitivity)
          this.x = dx / extent
          this.z = dz / extent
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
        if (!this.enabled || e.detail !== 0) return
        if (name === 'Jump') this.jump = true
        if (name === 'Light') this.release = true
        if (name === 'Stay') this.order=true
      })
    }
    window.addEventListener('keydown', e => {
      if (!this.enabled || !keys.has(e.code) || e.altKey || e.metaKey || e.ctrlKey ||
        (e.target instanceof HTMLElement && (e.target.closest('input,textarea,dialog,[contenteditable]') ||
          (e.code==='Space' && e.target.closest('button'))))) return
      e.preventDefault()
      if (e.repeat) return
      this.pressed.add(e.code)
      if(e.code==='KeyC' && !this.spirit.hidden)this.order=true
      if (e.code === 'Space') this.jump = true
      if (e.code === 'KeyE') this.orb.classList.add('key-held')
    })
    window.addEventListener('keyup', e => {
      if (this.pressed.delete(e.code) && e.code === 'KeyE') {
        this.release = true
        this.orb.classList.remove('key-held')
      }
    })
    window.addEventListener('blur', () => this.reset())
    // A frozen tab can miss both pointerup and keyup without a visibility change.
    for(const event of ['visibilitychange','freeze','resume'])
      document.addEventListener(event,()=>this.reset())
  }

  get enabled() { return !this.panel.hidden }
  set enabled(value: boolean) {
    this.panel.hidden = !value
    if (!value) this.reset()
  }

  applySettings(){
    this.root.classList.toggle('mirrored',settings.mirrored)
    this.root.classList.toggle('no-hints',!settings.hints)
    this.root.classList.toggle('still',settings.reducedMotion)
    this.root.classList.toggle('simple',settings.reducedEffects)
    this.root.style.setProperty('--control-inset',settings.inset+'px')
    this.root.style.setProperty('--control-size',settings.size+'px')
    this.root.style.setProperty('--control-opacity',String(settings.opacity/100))
  }

  // The ring follows simulation time, including partial holds and pauses.
  private charge(value:number){
    const next=Math.round(Math.min(1,Math.max(0,value))*100)
    if(this.progress===next)return
    this.progress=next
    this.orb.style.setProperty('--remaining',String(100-next))
  }

  hand(value:boolean,light?:Light){
    this.charge(light ? light.recalling || (light.charge-tuning.hold)/tuning.charge : 0)
    const icon = value ? icons.hand : icons.light
    if (this.pressIcon.getAttribute('d') !== icon) {
      this.pressIcon.setAttribute('d',icon)
      this.orb.classList.toggle('hand',value)
    }
  }

  companion(away?:boolean){
    if(this.spirit.hidden!==(away===undefined))this.spirit.hidden=away===undefined
    const label=away?'Come':'Stay'
    if(this.spirit.textContent!==label){
      this.spirit.textContent=label
      this.spirit.setAttribute('aria-label',label)
    }
  }

  reset() {
    this.order=false
    for(const touch of this.touches.values()) {
      const target=touch.target
      if(target instanceof Element && target.hasPointerCapture(touch.pointerId))
        target.releasePointerCapture(touch.pointerId)
    }
    this.touches.clear()
    this.charge(0)
    this.tap=undefined
    this.targetStarts.clear()
    this.pressed.clear()
    this.stick.hidden = true
    this.stick.removeAttribute('style')
    this.panel.querySelectorAll('.held,.key-held').forEach(el => el.classList.remove('held','key-held'))
    this.x = this.z = this.aimX = this.aimZ = 0
    this.jump = this.release = false
  }

  read() {
    const key = (a: string,b: string) => Number(this.pressed.has(a) || this.pressed.has(b))
    const x = this.x + key('KeyD','ArrowRight') - key('KeyA','ArrowLeft')
    const z = this.z + key('KeyS','ArrowDown') - key('KeyW','ArrowUp')
    const length = Math.max(1, Math.hypot(x,z))
    const light = this.touches.has('Light') || this.pressed.has('KeyE')
    const result = {x:x/length,z:z/length, jump:this.jump,light,release:this.release && !light,aimX:this.aimX,aimZ:this.aimZ,
      ...(this.order && {companion:true}),...(this.tap && {tap:this.tap})}
    this.order=false
    this.tap=undefined
    this.jump = this.release = false
    if (!light) this.aimX = this.aimZ = 0
    return result
  }
}
