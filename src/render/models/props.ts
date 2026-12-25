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
    [0, .75], [.36, .68], [.455, .655], [.497, .71], [.50, .775],
    [.47, .84], [.406, .925], [.32, .99], [.21, 1.055], [.11, 1.088], [0, 1.1],
  ], 30, (p, a, row) => {
    if (!row || row === 10) return
    const rim = Math.min(1, (10 - row) / 5)
    const swell = 1 + rim * (.016 * Math.sin(a * 5 + phase) + .02 * model.random())
    p.x *= swell
    p.z *= swell * .92
    p.y += rim * (.015 * Math.cos(a * 4 - phase) + (row < 4 ? .085 : .026) * model.random())
  }, ({ x, y, z }, row) => {
    if (row <= 2) return 0x38212d
    const rim = x - .82 * z + .055 * model.random()
    const shade = y - .14 * z + .051 * model.random()
    if (rim > .34 && row >= 4) return 0xf6a29f
    if (rim > .109 && row >= 4) return 0xbf7782
    return shade < .79 ? 0x61374f : 0x894f6c
  })
  return model.mesh()
}

export function rock(brightness = 1, seed = 1): Mesh {
  const model = new Facets(brightness, seed)
  const phase = model.random() * Math.PI * 2
  const skew = model.random() * .38
  model.shell([[.42, 0], [.5, .1], [.475, .24], [.36, .37], [.19, .47], [0, .5]], 13,
    (p, a, row) => {
      const ridge = 1 + .064 * Math.cos(4 * a + phase) + .09 * model.random()
      p.x = ridge * p.x + skew * p.y
      p.z *= ridge * .83
      if (row && row < 5) p.y += .055 * model.random()
    },
    ({x, y, z}) => {
      const light = y - z * .24 + x * .25 + model.random() * .1
      if (light < .14) return 0x171e30
      return light < .39 ? 0x282d3c : 0x3f4a60
    })
  return model.mesh()
}
