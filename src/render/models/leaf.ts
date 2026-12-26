import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three'

/** A cupped, pleated woodland leaf, centered where the stem meets its blade.
 * Positive Z is the near edge. Brightness only affects pigment. */
export function leaf(brightness = 1, seed = 1, distant = false, floating = false): Mesh {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }

  const positions: number[] = []
  const colors: number[] = []
  const pigments = floating ? [0x115355,0x258166,0x72bf68,0xc3e27e] : [0x0c2224, 0x163132, 0x1e4845, 0x2a6459]
  const palette = pigments.map(
    tint => new Color(tint).multiplyScalar(brightness ** 1.8)
  )
  function facet(a: Vector3, b: Vector3, c: Vector3, tone: number) {
    const { r, g, b: blue } = palette[tone]
    for (const p of [a, b, c]) {
      positions.push(p.x, p.y, p.z)
      colors.push(r, g, blue)
    }
  }

  const lobes = 9
  // Narrow ridges on either side of a central rib give each lobe a
  // long triangular shadow that tapers out before it reaches the rim.
  const ribs = distant ? [0,.19,.38,.52,.76,.91] : [0, .1, .23, .33, .435, .504, .61, .73, .85, .93]
  const rings = distant ? [0,.32,.74,1] : [0, .08, .24, .49, .65, .79, .93, 1]
  const phase = random() * .55
  const shape = Array.from({ length: lobes }, () => ({
    length: .94 + random() * .105,
    lift: .015 + random() * .07,
    curl: random() * .15 - .075,
    gloss: random()
  }))

  const blade: Vector3[][] = []
  for (const [index, lobe] of shape.entries()) {
    for (const t of ribs) {
      const angle = phase + (index + t) * 2 * Math.PI / lobes
      const arc = Math.sin(t * Math.PI)
      const edge = lobe.length * (.905 + .095 * Math.sqrt(arc)) + .068 * (random() - .5)
      blade.push(rings.map(r => {
        const radius = r * (1 + (edge - 1) * r ** 3)
        const theta = angle + lobe.curl * r + .024 * Math.sin(6*r) * arc
        const fold = .021 * Math.cos(t * 2 * Math.PI) + .013 * Math.sin(t * 4 * Math.PI)
        const y = r * (.1 + lobe.lift + fold + .023 * random()) - .08 * r ** 5
        return new Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius)
      }))
    }
  }

  for (let i = 0; i < blade.length; i++) {
    const a = blade[i], b = blade[(i + 1) % blade.length]
    const lobe = shape[Math.floor(i / ribs.length)]
    const stripe = i % ribs.length
    for (let j = 0; j < rings.length - 1; j++) {
      const rimLight = a[j].z > .43 && (stripe < 4 || stripe > 7) && (distant || j >= 3)
      const rib = stripe === (distant ? 2 : 4) && j < (lobe.gloss > .45 ? 6 : 3)
      // Fold shadows narrow towards the outside and pool at the stalk.
      const shadow = distant ? stripe===3 : stripe >= 5 && stripe <= 8 && j < (stripe===8 ? 3 : stripe===7 ? 4 : 5)
      const base = shadow || j === 0 ? 0 : rib ? 2 : 1
      const tone = base + Number(rimLight)
      if (j === rings.length - 2) {
        // Break up the silhouette with fine teeth between the broader lobes.
        const tooth = a[j+1].clone().lerp(b[j+1],.35+random()*.3)
        tooth.multiplyScalar(.971+.065*random())
        tooth.y += (random()-.5)*.039
        facet(a[j], b[j+1], tooth, tone)
        facet(a[j], tooth, a[j+1], random()<.27 ? 0 : tone)
      } else facet(a[j], b[j + 1], a[j + 1], tone)
      // Tiny irregular flecks sit just above the surface, mostly near the rim.
      if (!distant && j >= 2) {
        const p = a[j].clone().lerp(b[j + 1], random())
        p.y += .012
        const size = .009 + .014 * random()
        const q = p.clone(), r = p.clone()
        q.x += size * 1.65
        r.z += size * 2
        facet(p, q, r, random() > .86 ? Math.min(3, tone + 1) : Math.max(0, tone - 1))
      }
      if (j > 0) {
        const fleck = random() < (j > 4 ? .14 : .045)
        facet(a[j], b[j], b[j + 1], fleck ? Math.max(0, tone - 1) : tone)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
}
