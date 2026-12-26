import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three'

type Profile = [radius: number, height: number][]

// Each face keeps its own shade so the rings read as facets at phone resolution.
class Facets {
  private vertices: number[] = []
  private colors: number[] = []
  constructor(private brightness: number, private seed: number) {}

  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296 - 0.5
  }

  shell(profile: Profile, sides: number,
    shape: (p: Vector3, angle: number, row: number) => void,
    shade: (center: Vector3, row: number) => number) {
    const rings = profile.map(([radius, y], row) =>
      Array.from({ length: sides }, (_, i) => {
        const a = i * Math.PI * 2 / sides
        const p = new Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius)
        shape(p, a, row)
        return p
      }))
    for (let row = 1; row < rings.length; row++) {
      const bottom = rings[row - 1], top = rings[row]
      const face = (a: Vector3, b: Vector3, c: Vector3) => {
        const center = a.clone().add(b).add(c).divideScalar(3)
        const rgb = new Color(shade(center, row)).multiplyScalar(this.brightness ** 2)
        for (const p of [a,b,c]) {
          this.vertices.push(p.x, p.y, p.z)
          this.colors.push(rgb.r, rgb.g, rgb.b)
        }
      }
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        if (profile[row - 1][0]) face(bottom[i], top[i], bottom[j])
        if (profile[row][0]) face(top[j], bottom[j], top[i])
      }
    }
  }

  mesh() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.vertices, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
  }
}

export function mushroom(brightness = 1, seed = 1): Mesh {
  const model = new Facets(brightness, seed)
  const phase = model.random() * Math.PI * 2
  const lean = model.random() * .13
  model.shell([[.127, 0], [.114, .17], [.077, .41], [.087, .57], [.15, .77]], 12,
    (p, a) => {
      p.x += Math.sin(p.y * 6) * lean
      p.x *= 1 + .04 * Math.cos(5 * a)
    },
    ({x, y}) => y > .52 ? 0x322634 : x > .04 ? 0x87818a : x > -.05 ? 0x565868 : 0x333446)

  // Curl the lip back under itself. Small nicks interrupt the silhouette and
  // the pink shadow line where the stalk meets the underside.
  model.shell([
    [0, .748], [.34, .67], [.45, .673], [.495, .72], [.50, .778],
    [.475, .844], [.408, .932], [.31, 1.009], [.208, 1.063], [.11, 1.089], [0, 1.1],
  ], 38, (p, a, row) => {
    if (!row || row === 10) return
    const rim = Math.min(1, (10 - row) / 5)
    const swell = 1 + rim * (.024 * Math.sin(a * 5 + phase) + .022 * model.random())
    p.x *= swell
    p.z *= swell * .92
    p.y += rim * (.023 * Math.cos(a * 4 - phase) + (row < 4 ? .097 : .022) * model.random())
    p.x -= .045 * Math.max(0, p.y-.8)
  }, ({ x, y, z }, row) => {
    if (row <= 2) return 0x38212d
    const rim = x - .75 * z + .077 * model.random()
    // Irregular scallops in the shade beneath the cap, warm light grazing
    // the crown, and a narrow rim catching the light of the gate.
    const shade = y - .18 * z + .092 * model.random() + .025 * Math.sin(19*x + phase)
    if (rim > .362 && row >= 4) return 0xf6a29f
    if (rim > .081 && row >= 4) return 0xbf7782
    if (shade < .653) return 0x38212d
    return shade < .77 ? 0x61374f : 0x894f6c
  })
  return model.mesh()
}

export function rock(brightness = 1, seed = 1): Mesh {
  const model = new Facets(brightness, seed)
  const phase = model.random() * Math.PI * 2
  const skew = model.random() * .38
  model.shell([[.42, 0], [.5, .1], [.475, .24], [.405, .33], [.295, .40], [.19, .47], [0, .5]], 22,
    (p, a, row) => {
      const ridge = 1 + .064 * Math.cos(4 * a + phase) + .09 * model.random()
      p.x = ridge * p.x + skew * p.y
      p.z *= ridge * .83
      if (row && row < 6) p.y += .055 * model.random()
    },
    ({x, y, z}) => {
      const light = y - z * .24 + x * .25 + model.random() * .13
      if (light < .113) return 0x171e30
      return light < .452 ? 0x282d3c : 0x384458
    })
  return model.mesh()
}
