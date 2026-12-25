import { fresh, isSave, merge, type SaveData } from '../game/save'

type Snapshot={revision:number,data:SaveData}
type Cache=Snapshot & {token:string,code:string,queued:boolean}
const key='elowisp.v1'
const empty=():Cache=>({revision:0,data:fresh(),token:'',code:'',queued:false})

function load(storage:Pick<Storage,'getItem'|'setItem'>) {
  try {
    const item=JSON.parse(storage.getItem(key)??'null')
    if(item && isSave(item.data) && Number.isSafeInteger(item.revision) &&
      typeof item.code==='string' && typeof item.token==='string')return item as Cache
  } catch { /* Private browsing can disable persistence. */ }
  return empty()
}

class SaveError extends Error {
  constructor(readonly status:number){super('Save service returned '+status)}
}

async function api(path:string,token='',body?:object) {
  const method=body?(path==='save'?'PUT':'POST'):'GET'
  const headers=new Headers()
  if(token)headers.set('Authorization','Bearer '+token)
  if(body)headers.set('Content-Type','application/json')
  const response=await fetch('/api/'+path,{method,body:JSON.stringify(body),headers,signal:AbortSignal.timeout(8000)})
  if(!response.ok && response.status!==409)throw new SaveError(response.status)
  const result=await response.json()
  if(path==='save' && (!isSave(result.data) || !Number.isSafeInteger(result.revision)))throw new Error('Invalid save')
  return {...result,conflict:response.status===409}
}

export class Saves {
  private cache:Cache
  private pending?:Promise<void>
  private timer?:ReturnType<typeof setTimeout>
  private delay=2000
  private change=0
  private started=false
  persisted=true
  onChange:()=>void=()=>{}
  constructor(private storage:Pick<Storage,'getItem'|'setItem'>){
    this.cache=load(storage)
  }

  get data(){return this.cache.data}
  get code(){return this.cache.code}
  get queued(){return this.cache.queued}
  private persist(){
    try{
      this.storage.setItem(key,JSON.stringify(this.cache))
      this.persisted=true
    }catch{this.persisted=false}
  }

  // The live record stays in memory. Only these discrete game events enqueue writes.
  save() {
    this.cache.queued=true
    this.change++
    this.persist()
    return this.sync()
  }

  sync(){
    if(this.pending)return this.pending
    clearTimeout(this.timer)
    this.pending=this.flush().then(()=>{
      this.delay=2000
    }).catch(()=>{
      this.timer=setTimeout(()=>this.sync(),this.delay)
      this.delay=Math.min(60000,this.delay*2)
    }).finally(()=>{this.pending=undefined})
    return this.pending
  }

  private async flush(){
    const entry=this.cache
    if(!entry.token){
      const {token,recoveryCode}=await api('players','',{})
      if(!token||!recoveryCode)throw new Error('Could not create player')
      entry.token=token
      entry.code=recoveryCode
      this.persist()
    }else if(!this.started && !entry.queued){
      const server=await api('save',entry.token)
      if(server.revision>entry.revision){
        Object.assign(entry.data,merge(entry.data,server.data))
        entry.revision=server.revision
        this.persist()
        this.onChange()
      }
    }
    this.started=true
    let conflicts=0
    while(entry.queued){
      const change=this.change
      const result=await api('save',entry.token,{baseRevision:entry.revision,data:entry.data})
      entry.revision=result.revision
      if(result.conflict){
        Object.assign(entry.data,merge(entry.data,result.data))
        this.onChange()
        if(++conflicts>3)throw new Error('Busy save')
      } else if(change===this.change)entry.queued=false
      this.persist()
    }
  }

  async recover(code:string) {
    await this.pending
    if(this.queued)await this.sync()
    if(this.queued)throw new Error('Reconnect to sync your current game first.')
    const normalized=code.toUpperCase().replace(/[\s-]/g,'')
    try{
      const {token}=await api('recover','',{code:normalized})
      const {revision,data}=await api('save',token) as Snapshot
      clearTimeout(this.timer)
      Object.assign(this.cache,{token,code:normalized,revision,queued:false})
      Object.assign(this.data,data)
      this.started=true
      this.persist()
      this.onChange()
    }catch(e){
      if(e instanceof SaveError && e.status===429)throw new Error('Too many tries. Wait 15 minutes.')
      if(e instanceof SaveError && [400,401].includes(e.status))throw new Error('Check the twelve characters and try again.')
      throw new Error('Reconnect and try again.')
    }
  }
}
