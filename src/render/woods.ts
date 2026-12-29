import type { SaveData } from '../game/save'
import { active } from '../game/home'
import * as T from 'three'
import { at, sizeAt, ground } from '../game/camera'
import { batch, random, bayer } from './art'
import { leaf } from './models/leaf'
import { rock, mushroom } from './models/props'

export function woods(data:SaveData,detail=2,explore=false) {
  const rng = random(9)
  const backdrop: T.Mesh[] = []
  const foreground: T.Mesh[] = []
  const props: T.Mesh[] = []
  function stem(p: T.Vector3, q: T.Vector3, radius: number, color: number) {
    const mesh = new T.Mesh(new T.CylinderGeometry(radius*.7,radius,p.distanceTo(q),6),new T.MeshBasicMaterial({color}))
    mesh.position.lerpVectors(p,q,.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),p.clone().sub(q).normalize())
    return mesh
  }
  // Tiny buds need a highlight and a folded lip, not a full sphere.
  function bud(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    const mesh=new T.Mesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color}))
    mesh.position.set(x,y,z)
    mesh.scale.set(w,h,d)
    return mesh
  }
  // Each distant bark streak is a tapered ribbon in the trunk plane.
  const barkVerts:number[]=[],barkColors:number[]=[]
  const colors=[0x1f151d,0x19131e,0x110f1a,0x1b121c,0x15111c].map(c=>new T.Color(c))
  // Twisted bark ridges taper away at both ends in the deep forest.
  function bark(x:number,y:number,w:number,h:number,tilt:number,z:number,bend:number) {
    const c=Math.cos(tilt),s=Math.sin(tilt)
    const point=(u:number,v:number,depth:number)=>{
      u+=bend*Math.sin(6*v/h+.5)
      return at(x+u*c-v*s,y+u*s+v*c,z+depth)
    }
    for(let i=0;i<156;i++){
      const t=rng()-.5
      const u=t*w, v=(rng()-.5)*h*(1.11-1.6*t*t)
      const a=point(u,v,.19*rng())
      const b=point(u+rng()*4-2,v-h*(.04+rng()*.14),.24*rng())
      const radius=sizeAt(a,.5+rng()*2.1)
      const sx=radius*c,sy=-radius*s
      const A=[a.x-sx,a.y-sy,a.z],B=[a.x+sx,a.y+sy,a.z]
      const C=[b.x+.7*sx,b.y+.7*sy,b.z],D=[b.x-.7*sx,b.y-.7*sy,b.z]
      barkVerts.push(...A,...B,...C,...A,...C,...D)
      const color=colors[i%colors.length]
      for(let k=0;k<6;k++)barkColors.push(color.r,color.g,color.b)
    }
  }
  bark(224,214,22,137,.039,-10,5)
  bark(225,135,46,41,.04,-10,2)
  bark(303,64,88,53,-.47,-11,3)
  bark(85,365,39,186,1.02,-7,4)
  bark(164,359,18,120,.96,-6,3)
  bark(310,353,20,157,-1.30,-8,3)
  const ridges=new T.BufferGeometry()
  ridges.setAttribute('position',new T.Float32BufferAttribute(barkVerts,3))
  ridges.setAttribute('color',new T.Float32BufferAttribute(barkColors,3))
  backdrop.push(new T.Mesh(ridges,new T.MeshBasicMaterial({vertexColors:true})))
  const night=new T.Color(0x0a0f1e)
  const leaves = [
    [156,208,-7,129,.153,.242,1.07],[82,241,-7,140,.18,.24,.89],[3,237,-6.6,108,.26,.135,.72],
    [1,277,-5,107,.04,.34,.85],[135,295,-3.4,102,.13,.17,1.35],
    [22,329,-3.1,101,.03,.172,1.18],[348,219,-5.5,107,-.22,.08,1.17],
    [365,267,-6,94,-.38,.05,1.25],[325,380,-.5,117,-.205,.039,1.04],
    [337,447,4.2,130,-.25,-.16,.92],[26,431,5.6,113,.32,-.079,.78],
    [90,444,8.1,155,.42,-.205,.84],[6,466,5.1,82,.02,-.21,.68],
    [273,456,4.68,91,-.26,-.21,.72],[128,494,11.25,155,.393,-.631,.47],
    [288,481,7.1,156,-.47,-.285,.41]
  ]
  leaves.forEach(([x,y,z,w,tilt,angle,brightness],i)=>{
    const p=at(x,y,z), radius=sizeAt(p,w/2)
    // Use fewer pleats on small and deeply shaded leaves while exploring.
    // Preserve all of the hand-framed shapes on the title screen.
    const distant=(detail===0 && i>1) || (explore && (w<121 || brightness<.56))
    const model=leaf(brightness,9+i,distant)
    model.position.copy(p)
    model.rotation.set(angle,0,-tilt,'ZXY')
    model.scale.setScalar(radius)
    if(data.unlockedLevel>1 && z<0 && y>260 && x<150)model.position.y+=1.4
    if(z>7 && brightness<.55){
      // The backs of the lowest leaves catch only the night sky.
      const colors=model.geometry.getAttribute('color')
      const pigment=new T.Color()
      for(let j=0;j<colors.count;j++){
        pigment.fromBufferAttribute(colors,j).lerp(night,.75)
        colors.setXYZ(j,pigment.r,pigment.g,pigment.b)
      }
    }
    const layer = z>0 ? foreground:backdrop
    layer.push(model,stem(p,at(x-18,z>0?517:y+113,z-.7),radius*.028,z>0 ? 0x0d2224 : 0x0c131e))
  })
  // Broad shadowy fronds behind the mushrooms, with paired leaflets.
  for (const [x,y,z,width,tilt,light] of [
    [82,366,-3,81,.09,1.15],[115,378,-2.3,46,.11,.99],[185,343,-4,71,.01,.62],
    [314,337,-3,73,-.085,.95],[59,405,-2,64,-.25,.91],[29,412,-1.4,83,.33,.84],
    [302,407,-2,103,-.18,.8],[166,407,-1.3,74,-.35,.75]
  ]) {
    const p=at(x,y,z)
    const shrub=leaf(light,x,true)
    shrub.position.copy(p)
    shrub.rotation.set(-.04,0,-tilt,'ZXY')
    shrub.scale.setScalar(sizeAt(p,width/2))
    backdrop.push(shrub)
  }
  const living:T.Mesh[]=[]
  const caps:Array<()=>void>=[]
  for (const [x,y,width,light] of [[119,420,43,1.03],[128,430,28,.63],[280,445,28,.82],[302,432,31,.64],[3,423,42,.73],[361,445,40,.79],[55,495,36,.59],[88,502,28,.78]]) {
    const id=x===119?'mushroom-a':x===280?'mushroom-b':''
    const brightness=active(data,id)?1.78:data.awakened.includes(id)?1.35:light
    const mesh=mushroom(brightness,x)
    mesh.position.copy(ground(x,y))
    mesh.scale.setScalar(sizeAt(mesh.position,width))
    if(light<.9)mesh.rotation.y=.49
    if(id && data.flowers.length){
      // Keep only plantable caps separate from the static clearing.
      const material=mesh.material as T.MeshBasicMaterial
      caps.push(()=>{
        const target=active(data,id)?1.78:data.awakened.includes(id)?1.35:light
        material.color.setScalar((target/brightness)**2)
      })
      living.push(mesh)
    }else props.push(mesh)
  }
  for (const [x,y,width,light] of [[294,486,55,.94],[248,442,29,1.16],[268,456,36,.87],[141,437,22,1.2],[165,420,28,1.2],[176,466,30,1.17],[391,497,114,.98]]) {
    const mesh=rock(light,x)
    if(width>100)mesh.rotation.y=-.41
    mesh.position.copy(ground(x,y))
    mesh.scale.setScalar(sizeAt(mesh.position,width))
    props.push(mesh)
  }
  for (let i=0;i<18;i++){
    const p=ground(rng()*360,403+rng()*104)
    if(Math.abs(p.x-1.5+p.z*.68)<1.3)continue
    const flower=bud(p.x,.15+rng()*.21,p.z,.061,.075,.056,i%2?0x8d5267:0x663e58)
    props.push(flower,stem(flower.position,new T.Vector3(p.x,0,p.z),.012,0x255242))
  }
  // Small meadow flowers and clusters of wild ginger on the edge of the light.
  for(const [x,y,scale] of [[93,427,.8],[145,447,1],[173,422,.8],[248,439,.85],
    [114,453,1],[220,478,1],[295,446,1],[193,403,.56],[75,465,.76],[157,487,.72]]){
    const p=ground(x,y)
    for(let j=0;j<8;j++){
      const a=rng()*Math.PI*2
      const size=scale*(.104+rng()*.12)
      const frond=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
        color:[0x1a4843,0x245449,0x102d30,0x326252][j%4]}))
      frond.position.set(p.x+Math.cos(a)*size,.081+size*.43,p.z+Math.sin(a)*size)
      frond.scale.set(size,.036,.086)
      frond.rotation.set(0,-a,.35+rng()*.4,'YXZ')
      props.push(frond)
    }
  }
  // Fallen petals pick up a last glint of light in the shadows.
  for (const [x,y] of [[154,471],[175,458],[193,387],[169,391],[325,512],[67,444]]){
    const p=ground(x,y)
    for(let i=0;i<3;i++){
      const m=bud(p.x+i*.039,.17+rng()*.09,p.z,.049,.061,.052,
        [0x754159,0xb46574,0x925470][i])
      m.rotation.z=rng()-.5
      props.push(m)
    }
  }
  // Sparse dots hang in the cool air between the moonlit leaves.
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,
    vertexShader:`
      varying vec2 uvSky;
      void main(){
        uvSky=position.xy;
        gl_Position=vec4(position.xy,.9999,1.);
      }`,
    fragmentShader:bayer+`
      varying vec2 uvSky;
      void main(){
        float haze=length((uvSky-vec2(-.26,.43))*vec2(.67,1.));
        float d=pattern();
        vec3 night=vec3(10.,15.,30.);
        if(d<.0625 && haze<.64) night+=haze<.36?vec3(9.,13.,16.):vec3(4.,5.,6.);
        gl_FragColor=vec4(night/255.,1.);
      }`
  }))
  sky.frustumCulled=false
  sky.renderOrder=-1
  const front=batch(foreground)
  front.userData.surface='leaf'
  const canopy=batch(backdrop)
  canopy.userData.surface='leaf'
  for(const cap of living)cap.userData.surface='cap'
  const center = { value:new T.Vector3(-1,-1,42) }
  if(!explore)front.material.onBeforeCompile = shader => {
    shader.uniforms.center = center
    shader.fragmentShader = 'uniform vec3 center;\n'+bayer+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      if(distance(gl_FragCoord.xy,center.xy)<center.z && pattern()>.25) discard;
    `)
  }
  // A few broken speckles at the edges of each facet soften the large stones.
  const clearing=batch(props)
  clearing.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlocal=position;')
    shader.fragmentShader='varying vec3 local;\n'+bayer+shader.fragmentShader.replace(
      '#include <color_fragment>',`
        #include <color_fragment>
        vec2 uv=local.xy+local.z*vec2(.28,-.66);
        float grain=fract(sin(dot(floor(uv*14.),vec2(71.14,4.61)))*4236.);
        float shade=.62*grain+.38*pattern();
        diffuseColor.rgb*=shade<.23?.70:shade>.79?1.27:1.;
      `)
  }
  return { chunks:[sky,canopy,clearing,front,...living],center,relight:()=>caps.forEach(fn=>fn()) }
}
