import { Shape,tau } from '../obstacles/carving'
import { masks } from '../../levels/depths'
import * as THREE from 'three'
import { breeze } from '../foliage'
import { bayer, random } from '../art'
import { carving, type Family, type Point } from './gateCarving'
import { seals } from './gateSeals'
import { portalFragment } from './gateMagic'

// One mesh for the jambs, lintel, plants and the tiny world visible between them.
function masonry(family:Family,detail:number) {
  const positions: number[] = []
  const colors: number[] = []
  const surfaces: number[] = []
  // Independent starting states preserve the exact silhouettes of the original moss.
  const rand = random(2308190985)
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
    const stone = [(x>.45 ? 0x26363e : 0x48585c), lintel ? top : 0x70817d, lintel ? top : side,
      0x70817d, 0x363c51, 0x32384b, 0x343949, lintel ? 0x3e4456 : 0x494f61]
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
  }
  block(-.848, -.09, .346, 2.77, .46, 0xa5b1a4, 0x868b99)
  block(.848, -.09, .346, 2.77, .46, 0x2d3142, 0x656b7f)
  block(0, 2.65, 2.30, .46, .59, 0x3c465d, 0x747e91)

  for (const [x, y, z] of [[-.85, 2.38, .234], [.79, 1.26, .234], [-.56, 3.10, .329]]) {
    face(0x343947, 0, [x,y,z],[x+.06,y-.17,z],[x+.03,y-.16,z])
    face(0x3e4251, 0, [x+.04,y-.12,z],[x+.06,y-.17,z],[x-.075,y-.22,z])
    face(0x393c48, 0, [x+.036,y-.14,z],[x+.13,y-.10,z],[x+.048,y-.165,z])
  }

  function moss(x: number, y: number, z: number, h: number) {
    const color = pick([0x234d48,0x245e52,0x376653,0x22493f,0x102d2b])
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

  // Recess the opening behind the jambs. Keep the original back plane.
  face(0x000000,2,[-.76,-.04,-.2],[.76,-.04,-.2],[.76,2.76,-.2],[-.76,2.76,-.2])
  const tendril=random(1822397669)
  // Alternating pairs of heart-shaped leaves follow the wet stone.
  for(const [x,top,n] of [[-.94,3.1,9],[.86,3.1,14],[-.74,.92,7]]){
    for(let i=0;i<n;i++){
      const y=top-.081*i,u=x+.041*Math.sin(i*.71),z=y>2.655?.336:.26
      const h=(i%2?1:-1)*(.058+.045*tendril())
      const rim:Point=[u+h*1.6,y-.116,z+.01]
      face(0x174445,1,[u,y,z],[u+h*1.31,y-.024,z+.014],rim)
      face(i%4===0?0x77af75:0x397b5d,1,[u,y,z],rim,[u+.2*h,y-.09,z+.015])
    }
  }
  // Wrap the edges of the two old bronze clasps at their original depth.
  for(const side of [-1,1]){
    const x=.848*side
    for(const y of [.42,2.44]){
      const end=(dx:number,dy:number,z=.273):Point=>[x+dx*side,y+dy,z]
      face(0x392b29,3,end(-.199,-.143),end(.19,-.143),end(.19,.119),end(-.199,.119))
      for(const dy of [-.113,.065]){
        face(0x997348,3,end(-.199,dy,.285),end(.19,dy,.285),end(.19,dy+.053,.285),end(-.199,dy+.053,.285))
        face(0x93714c,3,end(.19,dy,.285),end(.19,dy+.053,.285),end(.19,dy+.053,-.23),end(.19,dy,-.23))
      }
    }
  }
  carving(face,family,detail)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('paint',new THREE.Uint8BufferAttribute(colors,3,true))
  geometry.setAttribute('surface',new THREE.Uint8BufferAttribute(surfaces,1))
  return geometry
}


export const palettes={
  solar:[0x513326,0x94542e,0xd88e39,0xebc36a,0xfff0b0],
  tide:[0x123c40,0x216e70,0x38a99f,0x6bd9ce,0xc7fff0],
  bloom:[0x41263e,0x783e64,0xb9618c,0xe99ab9,0xffdbe9]
}
export function gateFamily(level:number):Family{
  switch(level){
    case 2:case 7:case 9:case 11:case 13:return 'solar'
    case 3:case 5:case 10:case 14:return 'bloom'
    default:return 'tide'
  }
}

// Each scene owns one frame buffer per visible family. The threshold pool
// is shared across all gates. Both follow the normal scene disposal path.
export function gateKit(player=new THREE.Vector3(),detail=2){
  const frames=new Map<Family,THREE.BufferGeometry>()
  function frame(family:Family){
    let geometry=frames.get(family)
    if(!geometry){
      geometry=masonry(family,detail)
      frames.set(family,geometry)
    }
    return geometry
  }
  const pool=new THREE.PlaneGeometry(2.48,1.85).rotateX(-Math.PI/2).translate(0,.061,.68)
  return {frame,get geometry(){return frame('tide')},pool,player,detail}
}

// Paired finials frame the lintel without covering its state glyph.
function finials(level:number,tint:number,brightness:number){
  const crest=new Shape(),shade=0x374055,light=brightness?tint:0x657180
  for(const side of [-1,1]){
    const x=.29+side*.94,z=.03
    if(level===12){
      for(let i=0;i<3;i++){
        const a=x+side*(i*.147-.17)
        crest.spar([a,2.75,z],[a-.05,3.31+.18*i,z],.118,.018,shade,light)
      }
    }else if(level===13){
      for(let j=0;j<12;j++){
        const u=tau*j/12
        const dot=(a:number):[number,number,number]=>[x+.31*Math.sin(a),3.14+.36*Math.cos(a),z]
        crest.spar(dot(u),dot(u+tau/12),.036,.036,shade,light,4)
        if(!(j%2))crest.spar(dot(u),[x,3.14,z],.014,.022,shade,light,3)
      }
    }else if(level===14){
      crest.shell(x,z,8,[[3,.03,0],[3.07,.31,light],[3.28,.22,shade],[3.35,.032,light]])
      for(let j=-1;j<2;j++)crest.spar([x+.15*j,3.08,z],[x+.22*j,2.46+.19*j,z],.025,.014,light,light,4)
    }else{
      for(let j=0;j<5;j++)crest.blade([x,2.71+.082*j,0],
        [x+side*(.31+.11*j),2.87+.16*j,-.11],.112,.037,shade,light)
    }
  }
  return crest.mesh(.43+.57*brightness)
}

export function gate(brightness=1,tint=0xffffff,kit=gateKit(),level=1,deep=false){
  const {player,pool,detail}=kit
  const family=gateFamily(level)
  const geometry=kit.frame(family)
  const root=new THREE.Group()
  const ramp=palettes[family].map(c=>new THREE.Color(c).convertLinearToSRGB())
  const accent=new THREE.Color(tint).convertLinearToSRGB()
  if(level>3){
    const tintWeight=level===6?.68:family==='bloom'?.62:.41
    for(let i=1;i<=3;i++)ramp[i].lerp(accent.clone().multiplyScalar(.28+i*.22),tintWeight)
  }
  const uniforms={...breeze,player:{value:player},brightness:{value:brightness},
    tint:{value:ramp[3]},tones:{value:ramp},route:{value:level},seal:{value:deep?masks[level-12]:seals[level-1]},
    activated:{value:-1},departure:{value:0},
    motif:{value:family==='solar'?0:family==='tide'?1:2},detail:{value:detail}}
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
    fragmentShader:portalFragment,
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
        float strength=.18+decorations*(.105*approach+.012*sin(time*2.094395));
        float foot=length((abs(p-vec2(0.,.04))-vec2(.84,0.))*vec2(3.,4.));
        strength*=smoothstep(.18,.96,foot);
        gl_FragColor=vec4(mix(vec3(1.,.83,.44),tint,.78),light*brightness*strength);
      }`
  })
  const light=new THREE.Mesh(pool,spill)
  light.visible=brightness>0
  root.add(light)
  if(deep)root.add(finials(level,tint,brightness))
  root.rotation.y = -.48
  // Only committed transitions send a cue. Scene construction (including
  // adaptive quality changes) never fabricates an arrival.
  function flash(){
    uniforms.activated.value=brightness && breeze.decorations.value?breeze.time.value:-1
  }
  function depart(fraction:number){
    // The scene clock stops during the existing return fade.
    uniforms.departure.value=brightness?THREE.MathUtils.clamp(fraction,0,1):0
  }
  return Object.assign(root,{flash,depart})
}
