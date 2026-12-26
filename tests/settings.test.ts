import { it, expect } from 'vitest'
import { preferences } from '../src/game/settings'

it('separates device settings from player progress and rejects malformed values',()=>{
  const defaults=preferences(null)
  expect(preferences({quality:'extreme',size:NaN,hints:2,music:'20',token:'ignored'})).toEqual(defaults)
  expect(preferences({master:-1,opacity:0,size:24,sensitivity:900})).toMatchObject({
    master:0,opacity:40,size:56,sensitivity:150
  })
})
it('defaults to the system motion preference until explicitly changed',()=>{
  expect(preferences(null,true).reducedMotion).toBe(true)
  expect(preferences({reducedMotion:false},true).reducedMotion).toBe(false)
})
it('round-trips supported preferences and keeps toggles independent',()=>{
  const chosen=preferences({size:82,opacity:55,sensitivity:65,assist:false,mirrored:true,hints:false,
    muted:true,master:0,music:95,sfx:35,quality:'high',reducedMotion:false,reducedEffects:true})
  expect(preferences(JSON.parse(JSON.stringify(chosen)))).toEqual(chosen)
  expect(chosen).toMatchObject({quality:'high',mirrored:true,assist:false,master:0,music:95,sfx:35})
})
it('loads the old control layout with the same inset and bounds new settings',()=>{
  expect(preferences({size:74,mirrored:true})).toMatchObject({size:74,inset:12,mirrored:true})
  expect(preferences({inset:-1}).inset).toBe(0)
  expect(preferences({inset:155}).inset).toBe(32)
})
