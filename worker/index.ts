import { dawnHeader,dawnState,preservesDawn,withoutDawn } from '../src/game/dawnProgress'
import { classic,depthsHeader,preservesDepths } from '../src/game/expedition'
import { fresh, isSave, type SaveData } from '../src/game/save'
import { gatesHeader, gateView, restoreGates, catalogHeader, catalogVersion, fitsLegacy, legacyView, restoreLegacy } from '../src/game/legacy'
import { levels } from '../src/levels/catalog'

const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const maxBytes = 8192
const windowSeconds = 15 * 60
const attempts = 5

function reply(body: unknown, status = 200, headers: Record<string,string> = {}) {
  return Response.json(body, {status, headers:{'Cache-Control':'no-store', ...headers}})
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('')
}

async function digest(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return hex(new Uint8Array(hash))
}

function newToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)))
}

// Reject oversized bodies even when Content-Length is absent or inaccurate.
async function readBody(request: Request): Promise<Record<string,unknown> | Response> {
  const tooLarge = () => reply({error:'Request too large'},413)
  if (Number(request.headers.get('Content-Length')) > maxBytes) return tooLarge()
  const reader = request.body?.getReader()
  if (!reader) return {}
  const bytes = new Uint8Array(maxBytes)
  let offset = 0
  for (;;) {
    const {done,value} = await reader.read()
    if (done) break
    if (offset + value.byteLength > maxBytes) {
      await reader.cancel()
      return tooLarge()
    }
    bytes.set(value,offset)
    offset += value.byteLength
  }
  if (offset === 0) return {}
  try {
    const body:unknown = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset)))
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string,unknown>
  } catch { /* Invalid UTF-8 and malformed JSON are both client errors. */ }
  return reply({error:'Invalid JSON'},400)
}

async function createPlayer(db: D1Database) {
  const id = crypto.randomUUID()
  const token = newToken()
  const recoveryCode = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => alphabet[b & 31]).join('')
  const now = Date.now()
  // A D1 batch is transactional. Never issue a token without its initial save.
  await db.batch([
    db.prepare('INSERT INTO players (id,recovery_hash,created_at) VALUES (?,?,?)')
      .bind(id,await digest(recoveryCode),now),
    db.prepare('INSERT INTO tokens (token_hash,player_id,created_at) VALUES (?,?,?)')
      .bind(await digest(token),id,now),
    db.prepare('INSERT INTO saves (player_id,revision,data,updated_at) VALUES (?,0,?,?)')
      .bind(id,JSON.stringify(fresh()),now)
  ])
  return reply({token,recoveryCode},201)
}

async function recover(db:D1Database, request:Request, code:unknown) {
  const ip = await digest(request.headers.get('CF-Connecting-IP') ?? 'local')
  const now = Date.now()
  // Count attempts before looking up a code. Concurrent isolates share this limit.
  const allowed = await db.prepare(`
    INSERT INTO recovery_limits (ip_hash,attempts,expires_at) VALUES (?1,1,?2)
    ON CONFLICT(ip_hash) DO UPDATE SET
      attempts = CASE WHEN expires_at <= ?3 THEN 1 ELSE attempts+1 END,
      expires_at = CASE WHEN expires_at <= ?3 THEN ?2 ELSE expires_at END
    WHERE attempts < ?4 OR expires_at <= ?3
    RETURNING attempts
  `).bind(ip,now + windowSeconds*1000,now,attempts).first<{attempts:number}>()
  if (!allowed) return reply({error:'Too many attempts'},429,{'Retry-After':String(windowSeconds)})
  if (allowed.attempts === 1) {
    // Bound each cleanup to a handful of expired rate-limit records.
    await db.prepare(`DELETE FROM recovery_limits WHERE ip_hash IN
      (SELECT ip_hash FROM recovery_limits WHERE expires_at <= ? LIMIT 16)`).bind(now).run()
  }
  const value = typeof code === 'string' ? code.toUpperCase().replace(/[\s-]/g,'') : ''
  if (value.length !== 12 || Array.from(value).some(c => !alphabet.includes(c))) {
    return reply({error:'Invalid recovery code'},400)
  }
  const token = newToken()
  const issued = await db.prepare(`
    INSERT INTO tokens (token_hash,player_id,created_at)
    SELECT ?,id,? FROM players WHERE recovery_hash = ?
    RETURNING player_id
  `).bind(await digest(token),now,await digest(value)).first()
  return issued ? reply({token}) : reply({error:'Unknown recovery code'},401)
}

function advances(current:SaveData, next:SaveData) {
  if(!preservesDawn(current,next) || !preservesDepths(current,next) || next.unlockedLevel < current.unlockedLevel ||
     current.flowers.some(id=>!next.flowers.includes(id)) ||
     current.awakened.some(id=>!next.awakened.includes(id)) ||
     (next.plantedAt??0)<(current.plantedAt??0))return false
  // A completed level may clear its stone. Replaying an earlier level must
  // never replace a later checkpoint that is still needed for progression.
  const cp=current.checkpoint
  if(!cp || levels[current.unlockedLevel-1]?.id!==cp.level ||
     next.unlockedLevel>current.unlockedLevel)return true
  return next.checkpoint?.level===cp.level && next.checkpoint.stone>=cp.stone
}

async function save(db:D1Database, request:Request, body:Record<string,unknown>) {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
  const unauthorized = () => reply({error:'Invalid token'},401,{'WWW-Authenticate':'Bearer'})
  if (!token) return unauthorized()
  const select = db.prepare(`
    SELECT s.player_id,s.revision,s.data FROM saves s
    JOIN tokens t ON t.player_id=s.player_id WHERE t.token_hash=?
  `).bind(await digest(token))
  type Row = {player_id:string, revision:number, data:string}
  const row = await select.first<Row>()
  if (!row) return unauthorized()
  const current:unknown = JSON.parse(row.data)
  if (!isSave(current)) return reply({error:'Stored save is unavailable'},503)
  const legacy=request.headers.get(catalogHeader)!==catalogVersion
  const gates=Number(request.headers.get(gatesHeader)??7)
  if(!legacy && (!Number.isInteger(gates) || gates<7 || gates>levels.length))return reply({error:'Unknown catalog'},400)
  const limited=!legacy && gates<levels.length
  const deep=!legacy && !limited && request.headers.get(depthsHeader)==='1'
  const dawn=deep && request.headers.get(dawnHeader)==='1'
  const view=(data:SaveData)=>legacy?legacyView(data):limited?gateView(data,gates):
    dawn?data:deep?withoutDawn(data):classic(data)
  const server={revision:row.revision, data:view(current)}
  if(request.method==='GET')return reply(server)

  const {baseRevision,data}=body
  if(Object.keys(body).length!==2 || typeof baseRevision!=='number' ||
     !Number.isSafeInteger(baseRevision) || baseRevision<0 || !isSave(data) ||
     (!dawn && data.dawn) || (!deep && data.depths) || (legacy && !fitsLegacy(data)) || (limited && (data.unlockedLevel>gates+1 ||
       data.flowers.length!==gateView(data,gates).flowers.length || !!data.checkpoint!==!!gateView(data,gates).checkpoint)))return reply({error:'Invalid save'},400)

  if(row.revision!==baseRevision || !advances(server.data,data))return reply(server,409)
  const next=legacy?restoreLegacy(current,data):limited?restoreGates(current,data,gates):{
    ...data,
    ...(!deep && current.depths && {depths:current.depths}),
    ...(!dawn && current.dawn && {dawn:current.dawn})
  }
  if(!dawn && next){
    // A rollback browser may replace the sole checkpoint or collect the
    // second variant of a flower. Only the previous full save is evidence.
    const before=current.checkpoint, after=next.checkpoint
    const switched=before && after && before.level!==after.level &&
      Number(before.level.slice(7))>=12 && Number(after.level.slice(7))>=12
    const shared=deep && next.depths?.some((slot,i)=>
      slot.flower && !current.depths?.[i]?.flower && dawnState(current,12+i).flower)
    if(switched || shared){
      // A cleared classic checkpoint alone cannot establish a Dawn clear.
      const previous=switched?current:{...current,checkpoint:null}
      next.dawn=Array.from({length:4},(_,i)=>dawnState(previous,12+i))
    }
  }
  if(!next || !isSave(next))return reply(server,409)

  // The revision can still change between the read and write.
  const saved = await db.prepare(`
    UPDATE saves SET revision=revision+1,data=?,updated_at=?
    WHERE player_id=? AND revision=? RETURNING revision
  `).bind(JSON.stringify(next),Date.now(),row.player_id,baseRevision).first<{revision:number}>()
  if (saved) return reply({revision:saved.revision,data:view(next)})
  const latest = await select.first<Row>()
  if(!latest)return unauthorized()
  const newest:unknown=JSON.parse(latest.data)
  if(!isSave(newest))return reply({error:'Stored save is unavailable'},503)
  return reply({revision:latest.revision,data:view(newest)},409)
}

export default {
  async fetch(request: Request, env: Cloudflare.Env): Promise<Response> {
    const {pathname} = new URL(request.url)
    const allowed = pathname === '/api/save' ? ['GET','PUT']
      : pathname === '/api/players' || pathname === '/api/recover' ? ['POST'] : []
    if (!allowed.length) return reply({error:'Not found'},404)
    if (!allowed.includes(request.method)) return reply({error:'Method not allowed'},405,{Allow:allowed.join(', ')})
    if (!env.DB) return reply({error:'Save service unavailable'},503)
    try {
      const body = await readBody(request)
      if (body instanceof Response) return body
      if (pathname === '/api/players') {
        if (Object.keys(body).length) return reply({error:'Expected empty request'},400)
        return await createPlayer(env.DB)
      }
      if (pathname === '/api/recover') {
        if (Object.keys(body).length !== 1) return reply({error:'Expected recovery code'},400)
        return await recover(env.DB,request,body.code)
      }
      return await save(env.DB,request,body)
    } catch {
      return reply({error:'Save service unavailable'},503)
    }
  }
}
