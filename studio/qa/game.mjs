import assert from 'node:assert/strict'
import {readFileSync, realpathSync} from 'node:fs'
import {registerHooks, stripTypeScriptTypes} from 'node:module'
import {fileURLToPath} from 'node:url'

export async function game(){
  const root = new URL('../../src/',import.meta.url)
  const hooks = registerHooks({
    resolve(name,{parentURL}){
      assert.match(name,/^\.{1,2}\//)
      const target = new URL(name+'.ts',parentURL)
      assert.ok(target.href.startsWith(root.href))
      assert.match(target.href.slice(root.href.length),/^(?:game|levels|net)\/[\w-]+\.ts$/)
      assert.equal(realpathSync(fileURLToPath(target)),fileURLToPath(target))
      return {url:target.href,shortCircuit:true}
    },
    load(url){
      const source = stripTypeScriptTypes(readFileSync(new URL(url),'utf8'),{mode:'transform'})
      return {source,format:'module',shortCircuit:true}
    }
  })
  try {
    return {
      ...await import('../../src/game/run'), ...await import('../../src/game/tuning'),
      ...await import('../../src/game/expedition'), ...await import('../../src/levels/depths'),
      ...await import('../../src/game/save'), ...await import('../../src/net/saves')
    }
  } finally { hooks.deregister() }
}
