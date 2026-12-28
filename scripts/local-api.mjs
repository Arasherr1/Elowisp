// No Wrangler login, remote binding, persisted database or migration command.
import {Miniflare,convertV4MiniflareOptions} from 'miniflare'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'

const bundle=await build({entryPoints:['worker/index.ts'],write:false,format:'esm',bundle:true,platform:'browser'})
const worker=new Miniflare(convertV4MiniflareOptions({cf:false,modules:true,script:bundle.outputFiles[0].text,host:'127.0.0.1',
  d1Databases:['DB'],compatibilityDate:'2025-12-01'}))
try{
  const url=await worker.ready
  const db=await worker.getD1Database('DB')
  const statements=(await readFile('migrations/0001_initial.sql','utf8')).split(';').map(s=>s.trim()).filter(Boolean)
  await db.batch(statements.map(s=>db.prepare(s)))
  const child=spawn('npm',['run','test:api'],{stdio:'inherit',env:{...process.env,ELOWISP_TEST_PORT:url.port}})
  process.exitCode=await new Promise((resolve,reject)=>{
    child.once('error',reject)
    child.once('exit',code=>resolve(code??1))
  })
}finally{
  await worker.dispose()
}
