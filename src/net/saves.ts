import { dawnHeader,preservesDawn,projectedFlowers,recordDawn } from '../game/dawnProgress'
import { classic,depthsHeader,preservesDepths } from '../game/expedition'
import { fresh, isSave, merge, type SaveData } from '../game/save'
import { levels } from '../levels/catalog'
import { gatesHeader, catalogHeader, catalogVersion, fitsLegacy, legacyView, mergeLegacy } from '../game/legacy'

type Snapshot={revision:number,data:SaveData}
type Cache=Snapshot & {
  token:string, code:string, queued:boolean, pendingLegacy?:number, imported?:string
}
type StorageAccess=Pick<Storage,'getItem'|'setItem'>
const key='elowisp.v2'
const oldKey='elowisp.v1'
const empty=():Cache=>({revision:0,data:fresh(),token:'',code:'',queued:false})

function parseCache(raw:string):Cache|undefined {
  try {
    const item=JSON.parse(raw)
    // Keep the v2 envelope readable by shipped browsers. The sibling field
    // survives their round trip but is only sent in negotiated requests.
    // A rollback client may keep unknown fields on the envelope while
    // recovering a different player. Do not transfer their route history.
    if(item && 'dawnHistory' in item){
      const history=item.dawnHistory
      if(typeof history?.owner!=='string' || !Array.isArray(history.slots))return
      if(history.owner===item.code)item.data.dawn=history.slots
      delete item.dawnHistory
    }
    if(item && 'expedition' in item){
      if(!('expeditionOwner' in item) || item.expeditionOwner===item.code)item.data.depths=item.expedition
      delete item.expeditionOwner
      delete item.expedition
    }
    if(item && isSave(item.data) && Number.isSafeInteger(item.revision) && item.revision>=0 &&
       typeof item.queued==='boolean' && typeof item.code==='string' && typeof item.token==='string' &&
       !!item.code===!!item.token){
      const pending=item.projectedFlowers
      delete item.projectedFlowers
      const keys=item.data.flowers.filter((id:string)=>Number(id.slice(7))>=12)
      if(pending?.owner===item.code){
        if(!Array.isArray(pending.ids) || pending.ids.length>4 || !pending.ids.every((id:string)=>keys.includes(id)))return
        if(pending.ids.length)projectedFlowers.set(item.data,pending.ids)
      }else if(item.token && !item.data.depths && !item.data.dawn && keys.length){
        projectedFlowers.set(item.data,keys)
      }
      return item as Cache
    }
  } catch { /* Preserve damaged or newer-format records for recovery. */ }
}

function load(storage:StorageAccess) {
  let raw:string|null, oldRaw:string|null
  try {
    raw=storage.getItem(key)
    oldRaw=storage.getItem(oldKey)
  } catch {
    // Private browsing may disallow storage. Online progress still works.
    return {cache:empty(),unavailable:true}
  }
  const current=raw===null?undefined:parseCache(raw)
  if(raw!==null && !current)return {cache:empty(),incompatible:true}
  if(oldRaw===null || raw===oldRaw)return {cache:current??empty()}
  const old=parseCache(oldRaw)
  if(!old || !fitsLegacy(old.data))return current?{cache:current}:{cache:empty(),incompatible:true}

  // Leave the old cache intact. Remember the exact imported snapshot (without
  // credentials) so a pending write in another tab is adopted at most once.
  const imported=JSON.stringify([old.revision,old.data])
  if(!current)return {cache:{...old,imported,pendingLegacy:old.data.plantedAt??0},migrated:true}
  const samePlayer=(old.token && current.token===old.token) || (old.code && current.code===old.code)
  if(samePlayer && old.queued && current.imported!==imported) {
    Object.assign(current.data,mergeLegacy(old.data,current.data))
    current.imported=imported
    if(!current.queued)current.pendingLegacy=old.data.plantedAt??0
    current.queued=true
    return {cache:current,migrated:true}
  }
  return {cache:current}
}

// A 409 can arrive after the first full-catalog GET. Until the imported
// layout is committed (or edited here), it only owns the old visible sites.
function reconcile(entry:Cache,server:SaveData) {
  if(entry.pendingLegacy!==(entry.data.plantedAt??0)){
    const combined=merge(entry.data,server)
    // The shared v2 cache can contain a queued garden from a seven- or
    // eleven-gate browser. Even its latest edit cannot have lifted a
    // flower absent from its inventory. Keep unseen occupants on conflict,
    // but respect a deliberate lift if the device already knew the flower.
    for(const plant of server.planted){
      if(entry.data.flowers.includes(plant.flower) || combined.planted.some(p=>p.flower===plant.flower))continue
      combined.planted=combined.planted.filter(p=>p.spot!==plant.spot)
      combined.planted.push({...plant})
    }
    Object.assign(entry.data,combined)
    return
  }
  const layout=mergeLegacy(legacyView(entry.data),server)
  if(fitsLegacy(entry.data))Object.assign(entry.data,layout)
  else Object.assign(entry.data,merge(entry.data,server),{planted:layout.planted,plantedAt:layout.plantedAt})
}

class SaveError extends Error {
  constructor(readonly status:number,readonly retrySeconds=0){super('Save service returned '+status)}
}

async function api(path:string,token='',body?:object) {
  const method=body?(path==='save'?'PUT':'POST'):'GET'
  const headers=new Headers({[dawnHeader]:'1',[depthsHeader]:'1',[catalogHeader]:catalogVersion,[gatesHeader]:String(levels.length)})
  if(token)headers.set('Authorization','Bearer '+token)
  if(body)headers.set('Content-Type','application/json')
  // Snapshot this revision synchronously, even if a second stone is reached
  // in the same tick. Start the PUT deadline after the current frame releases
  // the JS stack, so a first draw of the ending cannot consume its network time.
  const payload=JSON.stringify(body)
  if(method==='PUT')await Promise.resolve()
  const response=await fetch('/api/'+path,{method,body:payload,headers,signal:AbortSignal.timeout(8000)})
  if(!response.ok && response.status!==409){
    const retry=Number(response.headers.get('Retry-After'))
    throw new SaveError(response.status,Number.isFinite(retry)?retry:0)
  }
  const result=await response.json()
  if(path==='save' && (!isSave(result.data) || !Number.isSafeInteger(result.revision)))throw new Error('Invalid save')
  return {...result,conflict:response.status===409}
}

export class Saves {
  private cache:Cache
  private pending?:Promise<void>
  private timer?:ReturnType<typeof setTimeout>
  private failures=0
  private retryAt=0
  get delayed(){return this.failures>0}
  private change=0
  private started=false
  persisted=true
  onChange:()=>void=()=>{}
  readonly incompatible:boolean
  constructor(private storage:StorageAccess){
    const loaded=load(storage)
    this.cache=loaded.cache
    this.incompatible=!!loaded.incompatible
    this.persisted=!this.incompatible && !loaded.unavailable
    if(loaded.migrated)this.persist()
  }

  get data(){return this.cache.data}
  get code(){return this.cache.code}
  get queued(){return this.cache.queued}
  private persist(){
    try{
      const {data}=this.cache
      const ids=projectedFlowers.get(data)
      this.storage.setItem(key,JSON.stringify({
        ...this.cache,data:classic(data),
        ...(ids && {projectedFlowers:{owner:this.cache.code,ids}}),
        ...(data.depths && {expedition:data.depths,expeditionOwner:this.cache.code}),
        ...(data.dawn && {dawnHistory:{owner:this.cache.code,slots:data.dawn}})
      }))
      this.persisted=true
    }catch{this.persisted=false}
  }

  // The live record stays in memory. Only these discrete game events enqueue writes.
  save() {
    if(this.incompatible)return Promise.resolve()
    this.cache.queued=true
    this.change++
    this.persist()
    return this.sync()
  }

  sync(){
    if(this.incompatible)return Promise.resolve()
    if(this.pending)return this.pending
    // Checkpoints still write the latest snapshot to disk during a quota window.
    if(Date.now()<this.retryAt)return Promise.resolve()
    clearTimeout(this.timer)
    this.pending=this.flush().then(()=>{
      this.failures=0
      this.retryAt=0
    }).catch((error:unknown)=>{
      // Only five automatic retries per outage. A later online event, checkpoint
      // or reload can resume a paused queue without changing the saved revision.
      this.failures++
      const status=error instanceof SaveError?error.status:0
      const requested=error instanceof SaveError?Math.min(86400,error.retrySeconds)*1000:0
      const delay=Math.max(requested,status===429?60000:0,2000*2**Math.min(this.failures-1,5))
      this.retryAt=Date.now()+delay
      if(this.failures<=5 && (status===0 || status===408 || status===429 || status>=500)){
        this.timer=setTimeout(()=>{this.retryAt=0;void this.sync()},delay)
      }
    }).finally(()=>{this.pending=undefined})
    return this.pending
  }

  private async flush(){
    const entry=this.cache
    const projected=projectedFlowers.get(entry.data)
    if(!entry.token){
      const {token,recoveryCode}=await api('players','',{})
      if(!token||!recoveryCode)throw new Error('Could not create player')
      entry.token=token
      entry.code=recoveryCode
      delete entry.pendingLegacy
      this.persist()
    }else if(projected || entry.pendingLegacy!==undefined || (!this.started && !entry.queued)){
      const server=await api('save',entry.token)
      // Verify old keys before even the first queued PUT. Keep inference
      // suspended through the merge, including for locally added HD tracks.
      for(const id of projected??[]){
        const rank=Number(id.slice(7))
        if(!server.data.depths?.[rank-12]?.flower)recordDawn(entry.data,rank,{flower:true})
      }
      // A legacy cache may be a projection of the same server revision. Read
      // the complete layout before allowing its first queued PUT.
      if(server.revision===entry.revision && !entry.queued && entry.pendingLegacy===undefined &&
        (projected || !preservesDawn(server.data,entry.data) || !preservesDepths(server.data,entry.data) || server.data.unlockedLevel>entry.data.unlockedLevel || server.data.flowers.length>entry.data.flowers.length ||
          server.data.planted.length>entry.data.planted.length || (!entry.data.checkpoint && server.data.checkpoint))){
        // A previous build cached a projection of this exact revision.
        Object.assign(entry.data,server.data)
        projectedFlowers.delete(entry.data)
        this.persist()
        this.onChange()
      }else if(projected || server.revision>entry.revision || entry.pendingLegacy!==undefined){
        reconcile(entry,server.data)
        projectedFlowers.delete(entry.data)
        if(!entry.queued)delete entry.pendingLegacy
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
      // A timed-out PUT can have committed before its reply was lost. If
      // the retry reads back exactly our current snapshot, the server has
      // already durably acknowledged this change. Never bump the revision twice.
      const alreadySaved=result.conflict && change===this.change &&
        JSON.stringify(result.data)===JSON.stringify(entry.data)
      if(result.conflict && !alreadySaved){
        reconcile(entry,result.data)
        this.onChange()
        if(++conflicts>3)throw new Error('Busy save')
      } else {
        delete entry.pendingLegacy
        if(change===this.change)entry.queued=false
      }
      this.persist()
    }
  }

  async recover(code:string) {
    if(this.incompatible)throw new Error('Update or reload Elowisp before recovering this save.')
    await this.pending
    if(this.queued)await this.sync()
    if(this.queued)throw new Error('Reconnect to sync your current game first.')
    const normalized=code.toUpperCase().replace(/[\s-]/g,'')
    try{
      const {token}=await api('recover','',{code:normalized})
      const {revision,data}=await api('save',token) as Snapshot
      clearTimeout(this.timer)
      this.failures=0
      this.retryAt=0
      if(this.cache.code!==normalized)delete this.cache.imported
      delete this.cache.pendingLegacy
      Object.assign(this.cache,{token,code:normalized,revision,queued:false})
      projectedFlowers.delete(this.data)
      delete this.data.dawn
      delete this.data.depths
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
