import type { Input } from '../game/input'
import type { Saves } from '../net/saves'
import type { Soundscape } from '../game/audio'
import './menu.css'

const crown=`<svg viewBox="0 0 168 38" aria-hidden="true" class="crown">
 <g id="sprig">
  <path d="M72 26 Q43 16 23 27 Q38 17 54 20 Q62 21 72 26M64 21 Q54 12 40 10 Q46 19 64 21M49 23 Q36 30 29 28 Q36 23 49 23M35 21 Q24 15 13 21 Q22 24 35 21M68 20 Q62 11 59 8 Q60 18 68 20"/>
  <path fill="#f6dfab" d="M12 16h-3v-3H6v3H3v2h3v3h3v-3h3zM44 29h2v2h-2zM69 6h2v2h-2z"/>
 </g><use href="#sprig" transform="translate(168,0) scale(-1,1)"/>
 <path fill="#ffe39e" d="M84 0Q86 15 97 18Q86 20 84 36Q82 20 71 18Q82 15 84 0Z"/>
 <path fill="white" d="M84 10L87 18L84 26L81 18Z"/>
</svg>`
const button=(id:string,label:string,style='')=>`<button type="button" class="${style}" data-action="${id}">${label}</button>`
const format=(code:string)=>code.match(/.{1,4}/g)?.join(' ')??''
type Screen='title'|'play'|'pause'|'code'|'recover'|'frame'

export class Menu {
  private panel=document.createElement('section')
  private hud=document.createElement('div')
  private count:HTMLElement
  private screen:Screen='title'
  private waiting=false
  private opening=false
  constructor(root:HTMLElement,private input:Input,private audio:Soundscape,private saves:Saves,
    private start:()=>void,private restart:()=>void,initial:Screen) {
    this.hud.className='hud'
    this.hud.innerHTML=`<button aria-label="Pause"><svg width="24" height="24" viewBox="0 0 24 24">
      <path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg></button>
      <span class="flowers"></span>`
    this.count=this.hud.querySelector('span')!
    this.hud.querySelector('button')!.onclick=()=>this.show('pause')
    this.panel.className='menu'
    root.append(this.panel,this.hud)
    this.panel.onclick=e=>{
      const action=(e.target as HTMLElement).closest('button')?.dataset.action
      if(!action || this.waiting)return
      if(action==='start')this.begin()
      if(action==='recover')this.show('recover')
      if(action==='back')this.show(this.screen==='code'?'pause':'title')
      if(action==='code')this.show('code')
      if(action==='resume')this.show('play')
      if(action==='restart'){this.restart();this.show('play')}
      if(action==='sound'){
        this.audio.enabled=!this.audio.enabled
        this.updateSound()
      }
    }
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||this.waiting)return
      if(this.screen==='pause')this.show('play')
      else if(this.playing)this.show('pause')
      else if(this.screen==='recover')this.show('title')
      else if(this.screen==='code')this.show('pause')
    })
    this.show(initial)
    if(initial==='title' && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      this.opening=true
      this.panel.hidden=true
    }
  }

  // Let the forest paint first. A tap or key skips the opening shot.
  present(){
    if(!this.opening)return
    this.opening=false
    const reveal=()=>{
      clearTimeout(timer)
      window.removeEventListener('pointerup',reveal)
      window.removeEventListener('keydown',reveal)
      this.panel.hidden=false
      this.panel.classList.add('reveal')
    }
    const timer=window.setTimeout(reveal,1800)
    window.addEventListener('pointerup',reveal)
    window.addEventListener('keydown',reveal)
  }
  get playing(){return this.screen==='play'}
  get paused(){return this.screen==='pause'||this.screen==='code'}

  private begin(){
    this.show('play')
    this.start()
  }

  private updateSound(){
    const toggle=this.panel.querySelector<HTMLButtonElement>('[data-action=sound]')!
    toggle.textContent='Sound · '+(this.audio.enabled?'On':'Off')
    toggle.setAttribute('aria-label','Sound')
    toggle.setAttribute('aria-pressed',String(this.audio.enabled))
  }

  update(flowerCount:number,plantable:boolean) {
    this.count.hidden=flowerCount===0
    if(this.count.textContent!=='✿  '+flowerCount)this.count.textContent='✿  '+flowerCount
    this.hud.parentElement!.classList.toggle('can-plant',plantable)
    if(this.screen==='code') {
      const label=this.panel.querySelector('output')!
      const status=this.panel.querySelector('p')!
      const value=format(this.saves.code)||'Connecting…'
      if(label.textContent!==value)label.textContent=value
      const text=!this.saves.persisted?"Local storage unavailable. Keep your code and stay online.":this.saves.queued?'Waiting to sync your progress.':
        this.saves.code?'Keep this code private. Use it to play on another device.':'Connect to get a recovery code.'
      if(status.textContent!==text)status.textContent=text
    }
  }

  private show(screen:Screen){
    this.screen=screen
    this.input.enabled=this.playing
    this.hud.hidden=!this.playing
    this.panel.hidden=this.playing||screen==='frame'
    this.audio.pause(this.paused||document.hidden)
    this.panel.className='menu '+screen
    if(screen==='title'){
      this.panel.innerHTML=`<header>${crown}<h1>Elowisp</h1></header><nav>
        ${button('start','Start','primary')}${button('recover','Continue with Code','quiet')}</nav>`
    }else if(screen==='pause'){
      this.panel.innerHTML=`<nav>${crown}<h2>Paused</h2>${button('resume','Resume','primary')}
        ${button('restart','Restart from Checkpoint')}${button('sound','Sound')}${button('code','Recovery Code')}</nav>`
      this.updateSound()
    }else if(screen==='code'){
      this.panel.innerHTML=`<nav>${crown}<h2>Recovery Code</h2><output></output><p></p>${button('back','Back')}</nav>`
      this.update(0,false)
    }else if(screen==='recover'){
      this.panel.innerHTML=`<form>${crown}<h2>Continue with Code</h2>
        <input aria-label="Recovery Code" required autocomplete="off" autocapitalize="characters"
          placeholder="XXXX XXXX XXXX" spellcheck="false" maxlength="18">
        <p role="alert"></p><button class="primary">Continue</button>${button('back','Back','quiet')}</form>`
      const field=this.panel.querySelector('input')!
      const error=this.panel.querySelector('p')!
      this.panel.querySelector('form')!.onsubmit=async e=>{
        e.preventDefault()
        if(this.waiting)return
        this.waiting=true
        error.textContent='Connecting…'
        try{
          await this.saves.recover(field.value)
          this.begin()
        }catch(err){error.textContent=err instanceof Error?err.message:'Try again.'}
        finally{this.waiting=false}
      }
    }else this.panel.replaceChildren()
  }
}
