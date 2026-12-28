import { flower } from './map'
import type { Input } from '../game/input'
import type { Saves } from '../net/saves'
import type { Soundscape } from '../game/audio'
import { qualities, ranges, settings, setSettings, type Slider, type Toggle } from '../game/settings'
import './menu.css'
import './settings.css'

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
type Screen='title'|'play'|'pause'|'code'|'recover'|'frame'|'settings'
const glyph=(path:string)=>`<svg viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${path}"/></svg>`
const gear=glyph('M8 1h4v2h2v1h2V3h1v1h1v2h-1v2h2v4h-2v2h1v2h-1v1h-2v-1h-2v1h-1v2H8v-2H6v-1H4v1H3v-1H2v-2h1v-2H1V8h2V6H2V4h1V3h2v1h2V3h1zM8 6h4v1h1v1h1v4h-1v1h-1v1H8v-1H7v-1H6V8h1V7h1z')
const tabs={
  Audio:glyph('M5 4h4V3h5V2h3v13h-1v1h-4v-1h-1v-2h1v-1h3V6h-3v1H7v10H6v1H2v-1H1v-2h1v-1h3z'),
  Controls:glyph('M5 4h10v1h2v2h1v3h1v6h-4v-1h-1v-2H6v2H5v1H1v-6h1V7h1V5h2zM5 6h2v2h2v2H7v2H5v-2H3V8h2zM12 9h2v2h-2zM14 7h2v2h-2z'),
  Display:glyph('M1 3h18v12h-7v1h3v2H5v-2h3v-1H1zM3 5v8h14V5zM13 6h2v2h-2zM4 12v-2h1V9h1V8h2v1h1v1h1v2z')
}
type Tab=keyof typeof tabs
const tabNames=Object.keys(tabs) as Tab[]

function slider(key:Slider,label:string){
  const [min,max,step]=ranges[key]
  return `<label class="slider"><span>${label}</span><span class="value" aria-hidden="true"></span>
    <input aria-label="${label}" type="range" data-slider="${key}" min="${min}" max="${max}" step="${step}" value="${settings[key]}"></label>`
}

function readout(input:HTMLInputElement) {
  const ratio=(input.valueAsNumber-Number(input.min))/(Number(input.max)-Number(input.min))
  const text=input.value+(['size','inset'].includes(input.dataset.slider!)?' px':'%')
  input.previousElementSibling!.textContent=text
  input.setAttribute('aria-valuetext',text)
  input.style.setProperty('--fill',(ratio*100)+'%')
}

function toggle(key:Toggle,label:string){
  return `<button role="switch" aria-checked="${settings[key]}" data-toggle="${key}">${label}<i aria-hidden="true"></i></button>`
}

function options(tab:Tab){
  if(tab==='Audio')return slider('master','Master volume')+slider('music','Music')+
    slider('sfx','Sound effects')+toggle('muted','Mute all')
  if(tab==='Controls')return slider('size','Control size')+slider('opacity','Opacity')+
    slider('sensitivity','Joystick sensitivity')+slider('inset','Button inset')+toggle('mirrored','Mirror controls')+toggle('assist','Aim assist')
  const modes=qualities.map(q=>`<button data-quality="${q}" aria-pressed="${q===settings.quality}">${q[0].toUpperCase()+q.slice(1)}</button>`).join('')
  return `<div class="modes" role="group" aria-label="Graphics quality"><span>Graphics quality</span><small>Auto adapts to your device. Ultra uses more power.</small><div>${modes}</div></div>`+
    toggle('hints','Hints')+toggle('reducedMotion','Reduced motion')+toggle('reducedEffects','Reduced effects')
}

export class Menu {
  returnHome=()=>{}
  inLevel=false
  private panel=document.createElement('section')
  private hud=document.createElement('div')
  private count:HTMLElement
  private total:HTMLElement
  private screen:Screen='title'
  private returnTo:'pause'|'title'='title'
  private waiting=false
  private opening=false
  constructor(root:HTMLElement,private input:Input,private audio:Soundscape,private saves:Saves,
    private start:()=>void,private restart:()=>void,initial:Screen) {
    this.hud.className='hud'
    this.hud.innerHTML=`<button aria-label="Pause"><svg width="24" height="24" viewBox="0 0 24 24">
      <path fill="currentColor" d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg></button>
      <span class="flowers" role="img">${flower}<b></b></span>`
    this.count=this.hud.querySelector('span')!
    this.total=this.count.querySelector('b')!
    this.hud.querySelector('button')!.onclick=()=>this.show('pause')
    this.panel.className='menu'
    root.append(this.panel,this.hud)
    this.panel.onclick=e=>{
      const pressed=(e.target as Element).closest('button')
      if(!pressed || this.waiting)return
      if(this.screen==='settings') {
        const {tab,toggle,quality}=pressed.dataset
        if(tab)this.openTab(tab as Tab)
        if(toggle){
          const key=toggle as Toggle
          setSettings({[key]:!settings[key]})
          pressed.setAttribute('aria-checked',String(settings[key]))
          this.changed()
        }
        if(quality){
          setSettings({quality:quality as typeof settings.quality})
          this.panel.querySelectorAll('[data-quality]').forEach(el=>el.setAttribute('aria-pressed',String(el===pressed)))
        }
      }
      const action=pressed.dataset.action
      if(action==='settings'){
        this.returnTo=this.playing||this.screen==='pause'?'pause':'title'
        this.show('settings')
      }
      if(action==='done')this.closeSettings()
      if(action==='start')this.begin()
      if(action==='recover')this.show('recover')
      if(action==='back')this.show(this.screen==='code'?'pause':'title')
      if(action==='code')this.show('code')
      if(action==='resume')this.show('play')
      if(action==='home')this.returnHome()
      if(action==='restart'){this.restart();this.show('play')}
      if(action==='sound'){
        this.audio.enabled=!this.audio.enabled
        this.updateSound()
      }
    }
    this.panel.oninput=e=>{
      const input=e.target as HTMLInputElement
      if(!input.dataset.slider)return
      setSettings({[input.dataset.slider]:input.valueAsNumber})
      readout(input)
      this.changed()
    }
    this.panel.onkeydown=e=>{
      const name=(e.target as HTMLElement).dataset.tab as Tab
      if(!name)return
      const i=tabNames.indexOf(name)
      const index=({ArrowLeft:i+2,ArrowRight:i+1,Home:0,End:2} as Record<string,number>)[e.key]
      if(index===undefined)return
      e.preventDefault()
      this.openTab(tabNames[index%tabNames.length])
    }
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||this.waiting||e.repeat)return
      if(this.screen==='settings')return this.closeSettings()
      if(this.screen==='pause')this.show('play')
      else if(this.playing)this.show('pause')
      else if(this.screen==='recover')this.show('title')
      else if(this.screen==='code')this.show('pause')
    })
    this.show(initial)
    if(initial==='title' && !settings.reducedMotion){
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
  get paused(){return this.screen==='pause'||this.screen==='code'||(this.screen==='settings'&&this.returnTo==='pause')}

  private changed(){
    this.input.applySettings()
    this.audio.applySettings()
  }

  private openTab(tab:Tab){
    for(const btn of this.panel.querySelectorAll<HTMLButtonElement>('[data-tab]')){
      const selected=btn.dataset.tab===tab
      btn.setAttribute('aria-selected',String(selected))
      btn.tabIndex=selected?0:-1
      if(selected)btn.focus({preventScroll:true})
    }
    const list=this.panel.querySelector<HTMLElement>('[role=tabpanel]')!
    list.setAttribute('aria-labelledby','tab-'+tab)
    list.innerHTML=options(tab)
    list.querySelectorAll<HTMLInputElement>('input').forEach(readout)
    list.scrollTop=0
  }

  private closeSettings(){
    this.show(this.returnTo)
    this.panel.querySelector<HTMLButtonElement>('[data-action=settings]')!.focus({preventScroll:true})
  }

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
    if(this.total.textContent!==String(flowerCount)){
      this.total.textContent=String(flowerCount)
      this.count.setAttribute('aria-label',flowerCount+' flower'+(flowerCount===1?'':'s'))
    }
    this.hud.parentElement!.classList.toggle('can-plant',plantable)
    if(this.screen==='code') {
      const label=this.panel.querySelector('output')!
      const status=this.panel.querySelector('p')!
      const value=format(this.saves.code)||'Connecting…'
      if(label.textContent!==value)label.textContent=value
      const text=!this.saves.persisted?"Local storage unavailable. Keep your code and stay online.":
        this.saves.queued && this.saves.delayed?'Saved on this device. Sync is temporarily unavailable.':
        this.saves.queued?'Waiting to sync your progress.':
        this.saves.code?'Keep this code private. Use it to play on another device.':'Connect to get a recovery code.'
      if(status.textContent!==text)status.textContent=text
    }
  }

  show(screen:Screen){
    this.screen=screen
    this.input.enabled=this.playing
    this.hud.hidden=!this.playing
    this.panel.hidden=this.playing||screen==='frame'
    this.audio.pause(this.paused||document.hidden)
    this.panel.className='menu '+screen
    if(screen==='title'){
      this.panel.innerHTML=`<header>${crown}<h1>Elowisp</h1></header><nav>
        ${button('start','Start','primary')}${button('recover','Continue with Code','quiet')}</nav>
        <button class="gear quiet" aria-label="Settings" data-action="settings">${gear}</button>`
      if(this.saves.incompatible){
        this.panel.querySelector('nav')!.innerHTML='<p role="alert">This save could not be read. Update or reload Elowisp to keep your progress.</p>'
      }
    }else if(screen==='settings'){
      this.panel.innerHTML=`<div class="folio" role="dialog" aria-labelledby="pref-heading" aria-modal="true">
        ${crown}<h2 id="pref-heading">Settings</h2>
        <div role="tablist" aria-label="Settings sections">${tabNames.map(tab=>
          `<button role="tab" data-tab="${tab}" id="tab-${tab}" aria-controls="preferences">${tabs[tab]}${tab}</button>`).join('')}
        </div>
        <div id="preferences" role="tabpanel"></div>
        ${button('done','Done','primary')}</div>`
      this.openTab('Audio')
    }else if(screen==='pause'){
      this.panel.innerHTML=`<nav>${crown}<h2>Paused</h2>${button('resume','Resume','primary')}
        ${button('restart','Restart from Checkpoint')}<div class="paired">${button('sound','Sound')}${button('settings','Settings')}</div>
        ${button('code','Recovery Code')}${this.inLevel?button('home','Return to Forest','quiet'):''}</nav>`
      this.updateSound()
      this.panel.querySelector<HTMLButtonElement>('[data-action=resume]')!.focus({preventScroll:true})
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
