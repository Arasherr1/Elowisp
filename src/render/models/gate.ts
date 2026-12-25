import * as THREE from 'three'
import { bayer, random } from '../art'

type Point = [number, number, number]

// One mesh for the jambs, lintel, plants and the tiny world visible between them.
export function gate(brightness = 1): THREE.Group {
  const root = new THREE.Group()
  const positions: number[] = []
  const colors: number[] = []
  const surfaces: number[] = []
  const rand = random(381)
  const pick = (palette: number[]) => palette[Math.floor(rand() * palette.length)]
  function face(color: number, material: number, ...points: Point[]) {
    for (let i = 1; i < points.length - 1; i++) {
      for (const [x, y, z] of [points[0], points[i], points[i + 1]]) {
        positions.push(x + y * .102, y + .022, z)
        colors.push(color >> 16, (color >> 8) & 255, color & 255)
        surfaces.push(material)
      }
    }
  }
  // Surface 0 is stone, 1 is vegetation, 2 is the sunlit opening.
  function block(x: number, y: number, w: number, h: number, d: number, side: number, top: number) {
    const rings = [0, .055, h - .055, h].map((dy, i) => {
      const bevel = i === 0 || i === 3 ? .045 : 0
      const a = w / 2 - bevel
      const b = d / 2 - bevel
      return [[-a+.047,b],[a-.047,b],[a,b-.046],[a,-b+.046],[a-.047,-b],[-a+.047,-b],[-a,-b+.046],[-a,b-.046]]
        .map(([u, v]): Point => [x + u + rand() * .012, y + dy + rand() * .022, v])
    })
    const stone = [(x>.45 ? 0x393e4c : 0x545e71), 0x60697c, side, 0x8390a1, 0x363c51, 0x32384b, 0x343949, 0x494f61]
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < 8; i++) {
        const n = (i+1)%8
        face(j === 0 ? 0x3e4456 : j === 2 ? top : stone[i], 0,
          rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i])
      }
    }
    face(top, 0, ...rings[3])
    face(0x343344, 0, ...rings[0])
    // Angular chips and mineral flecks on the weathered front face.
    for (let i = 0; i < w*h*70; i++) {
      const u = x + (rand() - .5) * (w-.116)
      const v = y + .06 + rand() * (h-.14)
      const z = d/2 + .004
      const r = .018 + rand()*.065
      face(pick([0x394154,0x423441,0x73788a,0x444b5d]),0,[u,v,z],[u+r*.64,v+r,z],[u-r*.37,v+r*.72,z])
    }
  }
  block(-.848, -.09, .346, 2.77, .46, 0xb7c2ca, 0x868b99)
  block(.848, -.09, .346, 2.77, .46, 0x2d3142, 0x656b7f)
  block(0, 2.65, 2.30, .46, .59, 0x3c465d, 0x747e91)

  for (const [x, y, z] of [[-.85, 2.38, .234], [.79, 1.26, .234], [-.56, 3.10, .329]]) {
    face(0x343947, 0, [x,y,z],[x+.06,y-.17,z],[x+.03,y-.16,z])
    face(0x3e4251, 0, [x+.04,y-.12,z],[x+.06,y-.17,z],[x-.075,y-.22,z])
    face(0x393c48, 0, [x+.036,y-.14,z],[x+.13,y-.10,z],[x+.048,y-.165,z])
  }

  function moss(x: number, y: number, z: number, h: number) {
    const color = pick([0x23504b,0x246658,0x317061,0x153f43,0x193333])
    const dx = (rand()-.37)*h
    face(color,1,[x-h*.32,y,z],[x+h*.32,y,z],[x+dx,y+h,z-.012])
  }
  for (let i=0; i<400; i++) {
    const x = (rand()-.5)*2.1
    const y = 3.11 - .066*Math.cos(x*6)
    moss(x,y,.54*rand()-.26,.04+rand()*.12)
  }
  for (let i=0; i<220; i++) {
    const y = rand()**2 * 1.53
    moss(-.805+.052*Math.cos(y*9)+.21*(rand()-.5),y,.254,.03+rand()*.09)
  }

  // The distant horizon compensates for the gate's angle. The nearer field
  // slopes toward the threshold, giving the flowers some real parallax.
  const far = -.20
  const field = (x: number, t: number): Point => [x,(1.575+.07*x)*t, .06-.24*t]
  face(0xcbe9fc,2,[-.76,-.04,far],[.76,-.04,far],[.76,2.76,far],[-.76,2.76,far])
  face(0xc2da62,2,field(-.736,0),field(.736,0),field(.736,1),field(-.736,1))
  for (let i=0; i<185; i++) {
    const [x,y,z] = field((rand()-.5)*1.27,rand())
    const w = .02 + rand()*.10
    const color = pick([0xb0cb52,0xa1bd4a,0xdef077,0xe4ec88])
    face(color,2,[x-w,y,z+.017],[x+w,y,z+.017],[x,y+.014+rand()*.036,z+.017])
  }
  for (let i=0;i<13;i++) {
    const [x,y,z] = field((rand()-.5)*1.21,.48+rand()*.49)
    const w = .045 + rand()*.064
    face(0x8db248,2,[x-w,y-w,z+.04],[x+w,y-w*.85,z+.04],[x+w,y,z+.04],[x-w,y,z+.04])
    for (let j=-1;j<=1;j++) {
      const u = x+j*w*.78
      face(j === 0 ? 0xfffed8 : 0xf1fcff,2,[u-w*.7,y,z+.05],[u,y+w*.48,z+.05],[u+w*.7,y,z+.05],[u,y-w*.47,z+.05])
    }
  }
  for (let i=0;i<170;i++) {
    const x = (rand()-.5)*1.35
    const y = rand()**3*.5
    const z = .08+rand()*.115
    const h = rand()**3*.37+.04
    const color = pick([0x748f41,0xf2fc99,0x95b749,0xacc85d,0xfafad6])
    face(color,2,[x-.024,y,z],[x+.022,y,z],[x+(rand()-.5)*.25,y+h,z])
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('paint',new THREE.Uint8BufferAttribute(colors,3,true))
  geometry.setAttribute('surface',new THREE.Float32BufferAttribute(surfaces,1))
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { brightness: { value: brightness } },
    vertexShader: `
      attribute vec3 paint;
      attribute float surface;
      varying vec3 rgb;
      varying float kind;
      varying vec3 local;
      void main() {
        rgb = paint;
        kind = surface;
        local = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float brightness;
      varying vec3 rgb;
      varying float kind;
      varying vec3 local;
      ${bayer}
      void main() {
        float d = pattern();
        vec3 c = rgb;
        if (kind < .5) {
          float fleck = fract(sin(dot(floor(local.xy*24.),vec2(5.94,37.34)))*3788.);
          float shade = fleck + .62*d + .2*step(2.9,local.y);
          c *= shade < .27 ? .79 : shade > 1.45 ? 1.20 : 1.;
        }
        vec3 dark = kind > 1.5 ? vec3(.06,.09,.126) : c*.56;
        gl_FragColor = vec4(mix(dark,c,brightness),1.);
      }`,
  })
  root.add(new THREE.Mesh(geometry,material))
  root.rotation.y = -.48
  return root
}
