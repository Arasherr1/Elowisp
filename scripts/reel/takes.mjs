// Position and bank of the camera are in game units. Keys use 60 Hz physics ticks.
// The first tick of "forest" follows the last tick of "home" for a continuous loop.
function ease(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const shots = [
  {
    name: 'forest', level: 4, stone: 2, count: 82, start: 211, cue: 'spring',
    keys: [[219, 42, 'wd'], [261, 0, 'e'], [267, 54, 'w']],
    camera(t, p) {
      const k = ease(.015, .85, t)
      return [p.x - .58 + 1.1 * k, p.y, p.z, 6.45 + 10.05 * k, 1.415 + .705 * k, 12 + 8 * k, 3 - 3 * k]
    },
  },
  {
    name: 'marsh', level: 8, stone: 1, count: 60, start: 33, cue: 'open',
    keys: [[18, 24, 'd'], [43, 0, 'c'], [125, 0, 'e']],
    camera(t, p) {
      const k = ease(.025, .53, t)
      return [p.x - .44 + 2.5 * k, .16, 0, 9.94 + 6.25 * k - .55 * t, 1.47 + .09 * t, 14.5 + 5.5 * t, -3 + 5 * t]
    },
  },
  {
    name: 'river', level: 1, stone: 4, count: 82, cue: 'jump',
    keys: [[15, 18, 'd'], [33, 24, 'e'], [122, 174, 'd'], ...[122, 164, 212, 254].map(i => [i, 0, 'jump'])],
    time: t => 119 + 175 * t,
    camera(t, p) {
      return [p.x + .65 - .51 * t, p.y * .125, p.z, 12.8 - 1.5 * Math.sin(Math.PI * t), 1.54, 20 + 5 * t, 5 - 10 * t]
    },
  },
  {
    name: 'moth', level: 3, stone: 5, count: 75, start: 107, cue: 'gate',
    keys: [[6, 25, 'a'], [74, 0, 'jump'], [74, 25, 'd']],
    camera(t, p, boss) {
      return [boss.x - .12 + .23 * Math.sin(3 * t), boss.y, 0, 8.9 + 3.5 * Math.sin(Math.PI * t * .93), .85 - .14 * t, 11 + 3 * t, -5 + 9 * t]
    },
  },
  {
    name: 'prism', level: 5, stone: 1, count: 60, cue: 'crystal',
    keys: [[20, 69, 'd'], [40, 0, 'e'], [100, 0, 'e'], [136, 0, 'e'], [147, 0, 'e'], [148, 34, 's'], [183, 0, 'e']],
    time: t => 83 + 125 * t,
    camera(t) {
      return [18.92 + 1.15 * t, .18, -.03 + 1.45 * ease(.34, 1, t), 12.38 + .9 * t, 1.47, 26.5 + 7.2 * t, 6 - 9 * t]
    },
  },
  {
    name: 'roots', level: 7, stone: 2, count: 83, cue: 'roots',
    keys: [[12, 72, 'd'], [92, 0, 'e'], [173, 185, 'd']],
    time: (t, i) => 69 + i * 3 + 24 * ease(0, .44, t),
    camera(t, p) {
      return [p.x + .75 + .94 * ease(.12, .66, t), 2.4, 0, 11.97 + 2.28 * t, 1.79 + .21 * t, 16 + 4.7 * t, -5 + 8 * t]
    },
  },
  {
    name: 'heart', level: 7, stone: 3, count: 90, cue: 'awakening',
    keys: [[11, 82, 'd'], [94, 24, 'e']],
    time: t => 107 + 206 * t + 464 * ease(.155, .95, t) + 48 * t * t,
    camera(t) {
      const fly = ease(.02, .26, t)
      const pull = ease(.205, .877, t)
      return [54.93 + .83 * fly + 1.24 * pull, 2.4, 0, 13.95 - .34 * fly + 14.4 * pull, 2.02 + .64 * fly + 6.52 * pull, 18 - 4.4 * pull, -3 + 4 * t]
    },
  },
  {
    name: 'home', level: 4, stone: 2, count: 68, start: 75, keys: [],
    camera(t, p) {
      const k = ease(.05, 1, t)
      return [p.x - .38 - .2 * k, p.y, p.z, 10.2 - 3.75 * ease(0, 1, t), 2.24 - .825 * k, 16 - 4 * ease(0, 1, t), -4 + 7 * k]
    },
  },
]

export default shots.map(shot => {
  const ticks = Array.from({length: shot.count}, (_, i) =>
    Math.round(shot.time ? shot.time(i / (shot.count - 1), i) : shot.start + i * 2))
  return {...shot, ticks}
})
