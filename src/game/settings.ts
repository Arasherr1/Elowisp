// Device preferences deliberately live outside the player's D1 progress.
const key = 'elowisp.settings.v1'
export const qualities = ['auto','low','medium','high','ultra'] as const
export const ranges = {
  master: [0,100,5], music: [0,100,5], sfx: [0,100,5],
  size: [56,88,2], inset: [0,32,2], opacity: [40,100,5], sensitivity: [50,150,5],
} as const
export type Slider = keyof typeof ranges
export type Toggle = 'muted' | 'mirrored' | 'assist' | 'hints' | 'reducedMotion' | 'reducedEffects'
export type Preferences = Record<Slider,number> & Record<Toggle,boolean> & {quality:typeof qualities[number]}

export function preferences(value:unknown, reduced=false):Preferences {
  const prefs:Preferences = {
    master:85, music:70, sfx:90, muted:false, size:64, inset:12, opacity:85,
    sensitivity:100, mirrored:false, assist:true, hints:true,
    quality:'auto', reducedMotion:reduced, reducedEffects:false,
  }
  if(!value || typeof value!=='object') return prefs
  const raw = value as Partial<Preferences>
  for(const name of Object.keys(ranges) as Slider[]) {
    const [min,max,step] = ranges[name]
    const n=raw[name]
    if(typeof n==='number' && Number.isFinite(n))
      prefs[name]=Math.max(min,Math.min(max,Math.round(n/step)*step))
  }
  for(const name of ['muted','mirrored','assist','hints','reducedMotion','reducedEffects'] as const) {
    if(typeof raw[name]==='boolean')prefs[name]=raw[name]
  }
  if(raw.quality && qualities.includes(raw.quality))prefs.quality=raw.quality
  return prefs
}

function load() {
  const reduced=typeof matchMedia!=='undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  try { return preferences(JSON.parse(localStorage.getItem(key)??'null'),reduced) }
  catch { return preferences(null,reduced) }
}
export const settings:Readonly<Preferences>=load()

export function setSettings(patch:Partial<Preferences>) {
  Object.assign(settings, preferences({...settings,...patch}))
  try { localStorage.setItem(key,JSON.stringify(settings)) }
  catch { /* Storage may be unavailable. The live settings still apply for this session. */ }
}
