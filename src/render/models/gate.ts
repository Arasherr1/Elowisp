import * as THREE from 'three'
import { breeze } from '../foliage'
import { bayer, random } from '../art'

type Point = [number, number, number]

// One mesh for the jambs, lintel, plants and the tiny world visible between them.
function masonry() {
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
    // Slice along the long axis. Vary adjacent bevels to show a worn edge
    // without moving the overall footprint or opening of the structure.
    const lintel = w > h
    const length = Math.max(w,h)
    const grain = random(lintel ? 95 : x > 0 ? 37 : 809)
    const slices = [0,.056]
    for(let u=.17;u<length-.14;u+=.09+grain()*.17)slices.push(u)
    slices.push(length-.06,length)
    const rings = slices.map((along, i) => {
      const end = i === 0 || i === slices.length-1
      const bevel = end ? .051 : .033 * (grain()-.46)
      const a = Math.min(w,h) / 2 - bevel
      const b = d / 2 - bevel
      const cut = .037 + grain()*.055
      return [[-a+cut,b],[a-.047,b],[a,b-.046],[a,-b+.046],[a-.047,-b],[-a+.047,-b],[-a,-b+.046],[-a,b-cut]]
        .map(([u, v]): Point => {
          const offset = u + (grain()-.5)*.028
          const axis = along + (grain()-.5)*.059
          const depth = v + (grain()-.5)*.015
          return lintel ? [x-w/2+axis,y+h/2+offset,depth] : [x+offset,y+axis,depth]
        })
    })
    const stone = [(x>.45 ? 0x393e4c : 0x545e71), lintel ? top : 0x60697c, lintel ? top : side,
      0x8390a1, 0x363c51, 0x32384b, 0x343949, lintel ? 0x3e4456 : 0x494f61]
    for (let j = 0; j < rings.length-1; j++) {
      for (let i = 0; i < 8; i++) {
        const n = (i+1)%8
        const chipped = (i === 7 || i === 1) && grain() < .23
        face(chipped || j === 0 ? 0x3e4456 : stone[i], 0,
          rings[j][i],rings[j][n],rings[j+1][n],rings[j+1][i])
      }
    }
    face(lintel ? side : top, 0, ...rings[rings.length-1])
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
    const y = 3.085 - .044*Math.cos(x*6)+.048*x
    moss(x,y,.48*rand()-.26,.04+rand()*.114)
  }
  for (let i=0; i<220; i++) {
    const y = rand()**2 * 1.53
    moss(-.805+.052*Math.cos(y*9)+.21*(rand()-.5),y,.254,.03+rand()*.09)
  }

  // The distant horizon compensates for the gate's angle. The nearer field
  // slopes toward the threshold, giving the flowers some real parallax.
  const far = -.20
  const field = (x: number, t: number): Point => [x,(1.66+.07*x)*t, .06-.24*t]
  face(0xcbe9fc,2,[-.76,-.04,far],[.76,-.04,far],[.76,2.76,far],[-.76,2.76,far])
  face(0xb5cf5d,2,field(-.736,0),field(.736,0),field(.736,1),field(-.736,1))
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
    const base=y-(.12+rand()*.36)
    face(0x738e3d,2,[x-.014,y,z+.047],[x+.014,y,z+.047],[x+w*.6,base,z+.089])
    face(0x8ba344,2,[x,y-.13,z+.066],[x-w*1.62,y-.05,z+.066],[x,y-.19,z+.066])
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

  // Alternating pairs of heart-shaped leaves follow the wet stone.
  for(const [x,top,n] of [[-.94,3.1,9],[.86,3.1,14],[-.74,.92,7]]){
    for(let i=0;i<n;i++){
      const y=top-.081*i,u=x+.041*Math.sin(i*.71),z=y>2.655?.336:.26
      const h=(i%2?1:-1)*(.058+.045*rand())
      const rim:Point=[u+h*1.6,y-.116,z+.01]
      face(0x174445,1,[u,y,z],[u+h*1.31,y-.024,z+.014],rim)
      face(i%4===0?0x77af75:0x397b5d,1,[u,y,z],rim,[u+.2*h,y-.09,z+.015])
    }
  }
  // Two old bronze ties hold each jamb. A brass seed above the sunlit
  // opening shares the threshold's brightness but keeps a dark engraved seat.
  for(const side of [-1,1]){
    const x=.848*side
    for(const y of [.42,2.44]){
      const end=(dx:number,dy:number,z=.273):Point=>[x+dx*side,y+dy,z]
      face(0x251f35,0,end(-.199,-.143),end(.19,-.143),end(.19,.119),end(-.199,.119))
      for(const dy of [-.113,.065]){
        face(0xac7747,0,end(-.199,dy,.285),end(.19,dy,.285),end(.19,dy+.053,.285),end(-.199,dy+.053,.285))
        face(0x8ca876,0,end(.19,dy,.285),end(.19,dy+.053,.285),end(.19,dy+.053,-.23),end(.19,dy,-.23))
      }
      face(0xd5bd77,3,end(-.077,0,.298),end(0,.093,.298),end(.077,0,.298),end(0,-.103,.298))
    }
    for(let i=0;i<5;i++){
      const u=side*(.211+.093*i),y=2.799+.017*i
      face(i%2?0xb48b59:0x539579,0,[u,y,.337],[u+side*.074,y+.087,.34],[u+side*.014,y+.109,.337])
    }
  }
  for(const [r,z,c] of [[.235,.363,0x2b2437],[.174,.376,0xca8e52],[.119,.389,0x493855],[.075,.398,0xffdf89]]){
    face(c,r<.1?3:0,[0,2.85+r,z],[.92*r,2.865,z],[0,2.85-r,z],[-.92*r,2.865,z])
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('paint',new THREE.Uint8BufferAttribute(colors,3,true))
  geometry.setAttribute('surface',new THREE.Float32BufferAttribute(surfaces,1))
  return geometry
}

// Share the carved stone, vines and field for this room's entire lifetime.
// The existing brightness parameter also controls the threshold light.
export function gateKit(player=new THREE.Vector3()) {
  const geometry=masonry()
  const pool=new THREE.PlaneGeometry(2.48,1.85).rotateX(-Math.PI/2).translate(0,.061,.68)
  return {geometry,pool,player}
}

export function gate(brightness=1,tint=0xffffff,{geometry,pool,player}=gateKit()){
  const root=new THREE.Group()
  const uniforms={...breeze,player:{value:player},brightness:{value:brightness},
    tint:{value:new THREE.Color(tint).convertLinearToSRGB()}}
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      uniform vec3 player;
      varying float nearGate;
      attribute vec3 paint;
      attribute float surface;
      varying vec3 rgb;
      varying float kind;
      varying vec3 local;
      void main() {
        nearGate=1.-smoothstep(.42,2.13,distance(modelMatrix[3].xyz,player));
        rgb = paint;
        kind = surface;
        local = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float brightness,time,decorations;
      varying float nearGate;
      uniform vec3 tint;
      varying vec3 rgb;
      varying float kind;
      varying vec3 local;
      ${bayer}
      float noiseAt(vec2 p) {
        return fract(sin(dot(floor(p),vec2(5.94,37.34)))*3788.);
      }
      void main() {
        float d = pattern();
        vec3 c = rgb;
        float edge=abs(local.x-.102*local.y);
        vec3 rim=mix(vec3(1.,.89,.64),tint,.62);
        if (kind < .5) {
          vec2 uv = local.xy+local.z*vec2(.44,-.18);
          float fleck = noiseAt(uv*27.);
          float vein = noiseAt(uv*vec2(10.,6.)+.46*fleck);
          float shade = fleck*.43 + .14*d + vein*.43;
          if (local.y>2.35 && local.y<2.82) shade-=.18;
          if (vein<.13 && fleck<.6) c=mix(c,vec3(.27,.15,.14),.47);
          c *= shade < .29 ? .79 : shade > .746 ? 1.15 : 1.;
          if(local.y<.29)c*=.81;
          if(local.y<2.67 && edge<.78 && local.z>-.18){
            c+=rim*(edge<.72?.31:.13)*brightness*(1.+.36*nearGate*decorations);
          }
        } else if(kind>2.5){
          c=mix(rgb,rim,.55+.28*decorations*nearGate);
          c*=1.+nearGate*.27*decorations;
        } else if (kind>1.5 && rgb.b>.95) {
          // Fine atmospheric dots carry through from the moonlit forest.
          if (d<.065) c *= .92;
          if (local.y+d*.13>2.58) c *= .88;
        }
        if(kind>1.5 && kind<2.5 && min(tint.r,min(tint.g,tint.b))<.99) c=mix(c,tint,.66)*(.33+.75*c.g);
        if(kind>1.5 && kind<2.5 && brightness>0.){
          float shine=sin(local.y*3.9-time*1.55+local.x*1.4);
          float spark=step(.987,noiseAt(local.xy*21.))*step(.31,shine);
          c+=rim*decorations*(.14*nearGate+.049*step(.81,shine)+.47*spark);
          if(edge>.63)c+=.13*rim;
        }
        vec3 dark = kind > 1.5 ? vec3(.06,.09,.126) : c*.56;
        gl_FragColor = vec4(mix(dark,c,brightness),1.);
      }`,
  })
  root.add(new THREE.Mesh(geometry,material))
  const spill=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms,
    vertexShader:`
      varying vec2 p;
      varying float approach;
      uniform vec3 player;
      void main(){
        approach=1.-smoothstep(.42,2.13,distance(modelMatrix[3].xyz,player));
        p=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      varying vec2 p;
      varying float approach;
      uniform float brightness,time,decorations;
      uniform vec3 tint;
      void main(){
        float v=length((p-vec2(0.,.22))*vec2(.84,.74));
        float beam=1.-smoothstep(.19,1.,v);
        float light=floor(beam*5.+pattern()*.51)*.2;
        float strength=.18+decorations*(.11*approach+.014*sin(time*2.));
        gl_FragColor=vec4(mix(vec3(1.,.83,.44),tint,.49),light*brightness*strength);
      }`
  })
  const light=new THREE.Mesh(pool,spill)
  light.visible=brightness>0
  root.add(light)
  root.rotation.y = -.48
  return root
}
