import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three'

/** A cupped, pleated woodland leaf, centered where the stem meets its blade.
 * Positive Z is the near edge. Brightness only affects pigment. */
export function leaf(brightness = 1, seed = 1): Mesh {
  let state = seed >>> 0
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }

  const positions: number[] = []
  const colors: number[] = []
  const palette = [0x0c2224, 0x163132, 0x1e4845, 0x2a6459].map(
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
  const ribs = [0, .1, .24, .36, .46, .5, .54, .65, .76, .9]
  const rings = [0, .09, .27, .53, .72, .86, .96, 1]
  const phase = random() * .55
  const shape = Array.from({ length: lobes }, () => ({
    length: .94 + random() * .09,
    lift: .015 + random() * .07,
    curl: random() * .11 - .055,
    gloss: random() > .4
  }))

  const blade: Vector3[][] = []
  for (const [index, lobe] of shape.entries()) {
    for (const t of ribs) {
      const angle = phase + (index + t) * 2 * Math.PI / lobes
      const arc = Math.sin(t * Math.PI)
      const edge = lobe.length * (.88 + .12 * Math.sqrt(arc)) + .055 * (random() - .5)
      blade.push(rings.map(r => {
        const radius = r * (1 + (edge - 1) * r ** 3)
        const theta = angle + lobe.curl * r
        const fold = .023 * Math.cos(t * 2 * Math.PI) + .019 * Math.sin(t * 4 * Math.PI)
        const y = r * (.1 + lobe.lift + fold + .016 * random()) - .08 * r ** 5
        return new Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius)
      }))
    }
  }

  for (let i = 0; i < blade.length; i++) {
    const a = blade[i], b = blade[(i + 1) % blade.length]
    const lobe = shape[Math.floor(i / ribs.length)]
    const stripe = i % ribs.length
    for (let j = 0; j < rings.length - 1; j++) {
      const rimLight = a[j].z > .4 && j >= 3
      const rib = stripe === 4 && lobe.gloss && j < 6
      const shadow = stripe >= 5 && stripe < 8 && j < 4
      const base = shadow || j === 0 ? 0 : rib ? 2 : 1
      const tone = base + Number(rimLight)
      facet(a[j], b[j + 1], a[j + 1], tone)
      // Tiny irregular flecks sit just above the surface, mostly near the rim.
      if (j >= 4) {
        const p = a[j].clone().lerp(b[j + 1], random())
        p.y += .003
        const size = .007 + .009 * random()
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
