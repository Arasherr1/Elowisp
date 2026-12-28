import { realms,emblems } from '../levels/depths'
import { catalog } from '../levels/catalog'
import type { SaveData } from '../game/save'
import './map.css'

const icon=(path:string,accent='')=>`<svg aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">
  <path fill="currentColor" fill-rule="evenodd" d="${path}"/>${accent?`<path fill="#ffedbb" d="${accent}"/>`:''}</svg>`

const crests=[
  icon('M1 6h2V5h2V4h4v1h2v1h2V5h2v2h-2v1h-3V7H8V6H5v1H3v1H1zM1 10h2V9h2V8h3v1h2v1h3V9h2v2h-2v1h-3v-1H8v-1H5v1H3v1H1z','M6 12h2v1H6zM3 3h1v1H3z'),
  icon('M1 5h6V4H6V2h3v1h1v3H9v1H1zM4 8h9V6h-1V4h2v1h1v4h-1v1H4zM2 11h7v1h1v2H7v-1H2z'),
  icon('M1 3h3v1h2v2h1v3H3V8H2V6H1zM15 3h-3v1h-2v2H9v3h4V8h1V6h1zM3 10h4v2H6v2H3zM13 10H9v2h1v2h3z','M7 5h2v7H7zM6 3h1v2H6zM9 3h1v2H9z'),
  icon('M1 8h1V6h2V4h2V3h4v1h2v2h2v2h1v2H1zM6 11h4v3H6zM4 7h2V6H4zM8 4h1v2H8zM11 7h1v1h-1z','M1 2h1v1H1zM13 1h1v1h1v1h-1v1h-1V3h-1V2h1z'),
  icon('M6 4h1V3h1V1h1v2h1v1h1v9h-1v2H6zM1 7h2v1h2v6H3v-2H2V9H1zM12 8h1V7h2v4h-1v2h-2z','M7 6h1V4h1v4H8v3H7z'),
  icon('M7 1h2v2h2v2H9v2h2V5h2v2h2v2h-2v2h-2V9H9v2h2v2H9v2H7v-2H5v-2h2V9H5v2H3V9H1V7h2V5h2v2h2V5H5V3h2zM3 3h2v2H3zM11 3h2v2h-2zM3 11h2v2H3zM11 11h2v2h-2z'),
  icon('M6 1h4v1h2v2h2v2h1v3h-3v1h-2v2h1v1h2v1H3v-1h2v-1h1v-2H4V9H1V6h1V4h2V2h2zM7 7H5V6H4v2h2v1h1zM9 7h2V6h1v2h-2v1H9z','M7 3h2v1h1v1H9v1H7V5H6V4h1z'),
  icon('M7 1h2v7h2V5h3v4h-2v2H9v1H7v-1H4V9H2V5h3v3h2zM1 13h14v2H1z'),
  icon('M2 1h2v1h5v1h5v6H9V8H4v7H2z'),
  icon('M1 2h3v2h2v2h4V4h2V2h3v4h-2v2h-3v6H6V8H3V6H1z'),
  icon('M7 1h2v3H7zM2 4h2v2H2zM12 4h2v2h-2zM3 10V8h2V6h6v2h2v2zM1 11h14v2H1z'),
  icon('M7 1h2v2h1v2h2v2h1v4h-2v2H5v-2H3V7h1V5h2V3h1z','M5 8h2v2h3v1H6v-1H5z'),
  icon('M7 15V9H4V8H2V6H1V4h4v1h2v2h2V4h2V3h4v3h-1v2h-2V9H9v6z','M7 1h2v3H7z'),
  icon('M6 1h4v1H7v2H5v5h1v2h2v1h5v-1h2v1h-2v2H5v-1H3v-2H2V5h1V3h3z','M11 3h1v2h2v1h-2v2h-1V6H9V5h2z'),
  icon('M7 1h2v1h2v2h3v2h-1v6h1v1H9v2H7v-2H2v-1h1V6H2V4h3V2h2z','M5 6h6v5H5z')
]

const arrow=icon('M7 1h2v2h2v2h2v2h2v2h-3V8h-2V7H9v7H7V7H6v1H4v1H1V7h2V5h2V3h2z')
const compass=icon('M2 3h1V2h3v1h1v1h2V3h2V2h3v1h1v10h-4v1H9v1H7v-1H5v-1H1V3zM3 4v7h3V5H5V4zM10 5v6h3V4h-2v1z')
const lock=icon('M5 2h6v1h1v4h2v7H2V7h2V3h1zM6 4v3h4V4zM7 9v3h2V9z')
export const flower=icon('M6 1h4v3h3v1h2v4h-3v2h1v2h-2v2H9v-2H7v2H5v-2H3v-2h1V9H1V5h2V4h3z','M7 6h2v1h1v2H9v1H7V9H6V7h1z')
const close=icon('M2 2h2v1h1v1h1v1h1v1h2V5h1V4h1V3h1V2h2v2h-1v1h-1v1h-1v1h-1v2h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1H9v-1H7v1H6v1H5v1H4v1H2v-2h1v-1h1v-1h1V9h1V7H5V6H4V5H3V4H2z')

const marks=emblems.map(rows=>icon(rows.map((row,y)=>[...row].map((c,x)=>
  c==='#'?'M'+(1+2*x)+' '+(1+2*y)+'h2v2h-2z':'').join('')).join('')))

export class Atlas {
  private deep=false
  get depths(){return this.deep && this.data.unlockedLevel>=12}
  private get latest(){
    if(this.depths){
      const first=realms.findIndex((_,i)=>this.data.depths?.[i]?.stone!==3)
      if(first>=0)return Math.min(11+first,this.data.unlockedLevel-1)
    }
    return Math.min(catalog.length,this.data.unlockedLevel)-1
  }
  private trigger=document.createElement('button')
  private dialog=document.createElement('dialog')
  private direction=-1
  private range=-1
  private index=-1

  constructor(root:HTMLElement,private data:SaveData,private visit:(index:number)=>void,private modal:(open:boolean)=>void,private switchPaths:()=>void){
    try{this.deep=localStorage.getItem('elowisp.paths')==='depths'}catch{/* Session only. */}
    const {trigger,dialog}=this
    trigger.type='button'
    trigger.hidden=true
    trigger.className='wayfinder'
    trigger.setAttribute('aria-label','Gate map')
    trigger.setAttribute('aria-haspopup','dialog')
    trigger.innerHTML=`<span>${compass}<b></b><i>${arrow}</i><small></small></span>`
    dialog.className='atlas'
    dialog.setAttribute('aria-labelledby','map-title')
    dialog.innerHTML=`<header><h2 id="map-title">Forest Gates</h2>
      <button type="button" aria-label="Close map">${close}</button></header>
      <div class="paths" role="group" aria-label="Outer gates">
        <button type="button">Beyond the Dawn</button><button type="button">The Depths</button>
      </div>
      <div class="atlas-route"></div><footer></footer>`
    root.append(trigger,dialog)
    dialog.querySelectorAll<HTMLButtonElement>('.paths button').forEach((b,i)=>{
      b.onclick=()=>{
        if(this.deep===!!i)return
        this.deep=!!i
        try{localStorage.setItem('elowisp.paths',i?'depths':'dawn')}catch{/* Session only. */}
        this.index=-1
        this.populate()
        this.focusGate()
        this.switchPaths()
      }
    })
    trigger.onclick=()=>this.show()
    dialog.querySelector('header button')!.addEventListener('click',()=>this.hide())
    dialog.oncancel=e=>{e.preventDefault();this.hide()}
    window.addEventListener('keydown',e=>{
      if(!this.open)return
      if(e.key==='Escape'){
        e.preventDefault()
        e.stopImmediatePropagation()
        this.hide()
      }
    },true)
    dialog.onkeydown=e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return
      const list=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-gate]:enabled'))
      const current=list.indexOf(document.activeElement as HTMLButtonElement)
      const step=e.key==='ArrowDown'?1:-1
      const target=e.key==='Home'?0:e.key==='End'?list.length-1:(current+step+list.length)%list.length
      e.preventDefault()
      list[target]?.focus()
    }
  }

  get open(){return this.dialog.open}

  update(atHome:boolean,x:number,z:number){
    const {trigger,data}=this
    if(trigger.hidden===atHome)trigger.hidden=!atHome
    if(!atHome){
      if(this.open)this.hide()
      return
    }
    const index=this.latest
    const {gate}=catalog[index]
    const name=this.depths?realms[index-11].name:catalog[index].name
    const dx=gate.x-x,dz=gate.z-z
    const range=Math.round(Math.hypot(dx,dz))
    const direction=(Math.round(Math.atan2(dx,-dz)*4/Math.PI)+8)%8
    if(this.index!==index || this.range!==range || this.direction!==direction){
      this.index=index
      this.range=range
      this.direction=direction
      trigger.querySelector('b')!.textContent=name
      trigger.querySelector('i')!.style.transform=`rotate(${direction*45}deg)`
      trigger.querySelector('small')!.textContent=String(range)
      trigger.setAttribute('aria-description',`${name}, ${range} steps away`)
    }
  }

  private show(){
    if(this.open||this.trigger.hidden)return
    this.populate()
    this.modal(true)
    this.dialog.showModal()
    this.focusGate()
  }
  private focusGate(){
    this.dialog.querySelector<HTMLButtonElement>(`[data-gate="${this.latest+1}"]`)!.focus()
  }
  private populate(){
    const {dialog,data}=this
    const paths=dialog.querySelector<HTMLElement>('.paths')!
    paths.hidden=data.unlockedLevel<12
    paths.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===this.depths)))
    const route=dialog.querySelector('.atlas-route')!
    route.replaceChildren()
    dialog.querySelector('h2')!.textContent=this.depths?'The Depths':'Forest Gates'
    catalog.forEach(({name,level,color},index)=>{
      const alt=this.depths && index>=11
      const stamp=data.depths?.[index-11]
      if(alt)({name,color}=realms[index-11])
      const done=alt?stamp?.stone===3:level.number<data.unlockedLevel
      const status=level.number>data.unlockedLevel?'Locked':done?'Completed':'Open'
      const found=alt?stamp?.flower:data.flowers.includes(level.id)
      const gate=document.createElement('button')
      gate.type='button'
      gate.dataset.gate=String(index+1)
      gate.style.setProperty('--gem','#'+color.toString(16).padStart(6,'0'))
      gate.disabled=status==='Locked'
      gate.classList.toggle('current',status==='Open')
      gate.setAttribute('aria-label',`${name}, ${status}${found?', secret flower found':''}`)
      gate.innerHTML=`<span class="crest">${alt?marks[index-11]:crests[index]}</span>
        <span class="place">${name}<small>${status}${found?' · Flower found':''}</small></span>
        <span class="token">${gate.disabled?lock:found?flower:''}</span>
        ${gate.disabled?'':'<i>'+arrow+'</i>'}`
      gate.onclick=()=>{
        if(level.number>this.data.unlockedLevel)return
        this.hide()
        this.visit(index)
      }
      route.append(gate)
    })
    dialog.querySelector('footer')!.innerHTML=`${flower} ${data.flowers.length} of ${catalog.length} secret flowers`
    if(this.depths)dialog.querySelector('footer')!.innerHTML=`${flower} ${data.depths?.filter(d=>d.flower).length??0} of 4 depth blooms`
  }

  private hide(){
    if(!this.open)return
    this.dialog.close()
    this.modal(false)
    if(!this.trigger.hidden)this.trigger.focus({preventScroll:true})
  }
}
