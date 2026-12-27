// One four-beat bar at 75 bpm for each biome. Use the actual 60 Hz simulation,
// sampling 1–2 ticks per frame. Keep the camera's movement independent of cuts.
function ease(a,b,x) {
  const t = Math.min(1, Math.max(0, (x-a)/(b-a)))
  return t*t*(3-2*t)
}

export const intro = 144
export const bar = 96

// shot.range limits the excerpt. Inputs may precede the first visible frame.
const shots = [
  {
    name:'river', level:1, stone:4, range:[135,254], cue:'jump',
    keys:[[15,18,'d'], [33,24,'e'], [122,174,'d'], ...[122,164,212,254].map(i => [i,0,'jump'])],
    camera(t,p) {
      return [p.x+.82-.94*t, p.y*.12, p.z, 12.92-1.6*t, 1.48, 18+4*t, 3-5*t]
    },
  },
  {
    name:'chase', level:2, stone:6, range:[12,149], cue:'pickup',
    keys:[[1,24,'d'], [96,50,'d']],
    camera(t,p) {
      return [p.x+1.14-.93*t, 0, 0, 11.96-1.27*t, 1.54, 15+2*t, -3+4*t]
    },
  },
  {
    name:'moth', level:3, stone:5, range:[102,226], cue:'gate',
    keys:[[6,25,'a'], [74,0,'jump'], [74,25,'d']],
    camera(t,p,boss) {
      return [boss.x-.12+.23*t, boss.y, 0, 11.96-2.43*t, .88-.19*t, 12+2*t, -4+7*t]
    },
  },
  {
    name:'forest', level:4, stone:2, range:[214,333], cue:'spring',
    keys:[[219,42,'wd'], [261,0,'e'], [267,54,'w']],
    camera(t,p) {
      const k = ease(.05,.95,t)
      return [p.x-.23+.44*k, p.y, p.z, 9.6+4.75*k, 1.74+.26*k, 14+4*k, 3-4*k]
    },
  },
  {
    name:'prism', level:5, stone:1, range:[76,213], cue:'crystal',
    keys:[[20,69,'d'], [40,0,'e'], [100,0,'e'], [136,0,'e'], [147,0,'e'], [148,34,'s'], [183,0,'e']],
    camera(t) {
      return [18.78+1.37*t, .18, -.05+1.5*ease(.35,1,t), 12.98+.5*t, 1.47, 26+6*t, 5-7*t]
    },
  },
  {
    name:'thaw', level:6, stone:4, range:[85,239], cue:'open',
    keys:[[1,83,'d'], [93,0,'e'], [174,80,'d']],
    camera(t,p) {
      return [p.x+.92+1.1*ease(.22,.72,t), 2.2, 0, 12.7+2.85*t, 1.76, 16+3*t, -2+4*t]
    },
  },
  {
    name:'heart', level:7, stone:3, range:[538,653], cue:'awakening',
    keys:[[11,82,'d'], [94,24,'e']],
    camera(t) {
      const k = ease(-.18,1.28,t)
      return [56.31+.72*k, 2.4, 0, 18.7+8.4*k, 4.55+3.12*k, 15-2*k, -2+3*t]
    },
  },
  {
    name:'marsh', level:8, stone:1, range:[30,156], cue:'open',
    keys:[[18,24,'d'], [43,0,'c'], [125,0,'e']],
    camera(t) {
      return [12.66+2.62*ease(-.1,.84,t), .16, 0, 12.7+2.8*t, 1.41, 16+4*t, -2+4*t]
    },
  },
  {
    name:'vault', level:9, stone:2, range:[180,291], cue:'spring',
    keys:[[5,0,'c'], [132,50,'d'], [207,0,'jump'], [207,76,'d']],
    camera(t,p) {
      return [p.x+1.07-.65*t, 1+.54*p.y, 0, 15.8+1.45*Math.sin(t*Math.PI), 1.52, 14+4*t, -3+5*t]
    },
  },
  {
    name:'split', level:10, stone:1, range:[12,125], cue:'crystal',
    keys:[[19,0,'c'], [30,44,'d'], [86,0,'e']],
    camera(t) {
      return [11.64+.62*t, 0, 0, 14.9-.66*t, 1.45, 30+6*t, 19-4*t]
    },
  },
  {
    name:'twin', level:11, stone:2, range:[226,380], cue:'awakening',
    keys:[[7,0,'c'], [8,118,'d'], [193,134,'d']],
    camera(t,p) {
      return [p.x+.56+.82*t, p.y, 0, 13.35+2.5*t, 1.48+.29*t, 14+3*t, -3+5*t]
    },
  },
]

export default shots.map(shot => {
  const [a,b] = shot.range
  const ticks = Array.from({length:bar}, (_,i) => Math.round(a+(b-a)*i/(bar-1)))
  return {...shot, ticks}
})
