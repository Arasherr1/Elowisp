import * as T from 'three'
import type { Light, Bud } from '../game/light'
import type { Player } from '../game/player'
import { tuning } from '../game/tuning'
import { bayer } from './art'

function disk(fragment: string, billboard = false) {
  const geometry = new T.PlaneGeometry(2,2)
  if (!billboard) geometry.rotateX(-Math.PI/2)
  const material = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`
      varying vec2 p;
      void main(){
        p = uv*2.-1.;
        gl_Position = projectionMatrix * ${billboard
          ? '(modelViewMatrix * vec4(0.,0.,0.,1.) + vec4(position.xy,0.,0.))'
          : 'modelViewMatrix * vec4(position,1.)'};
      }`,
    fragmentShader:bayer+`
      varying vec2 p;
      void main(){
        float r=length(p);
        if(r>1.) discard;
        float d=pattern();
        ${fragment}
      }`
  })
  return new T.Mesh(geometry,material)
}

export function starlight(){
  return disk(`
    vec2 q=abs(p);
    float star=pow(q.x,.5)+pow(q.y,.5);
    if(r<.145 || star<.73) gl_FragColor=vec4(1.,1.,.95,1.);
    else if(r<.235) gl_FragColor=vec4(1.,.91,.35,1.);
    else if(r<.289 || star<.88) gl_FragColor=vec4(.96,.55,.09,1.);
    else {
      if(d>1.19*pow(1.-r,2.)) discard;
      gl_FragColor=vec4(1.,.94,.6,.71);
    }`,true)
}

export function magic() {
  const root = new T.Group()
  const shade = disk(`
    if(d > 1.6-r) discard;
    gl_FragColor=vec4(.12,.16,.18,.55);`)
  shade.name='landing-shadow'
  const field = disk(`
    float spoke=min(abs(p.x),abs(p.y));
    if(ready && spoke<.046 && r>.88+spoke*1.4)
      gl_FragColor=vec4(1.,1.,.84,1.);
    else if(r>.977)gl_FragColor=vec4(1.,.97,.79,ready?.9:.65);
    else if(r>.954)gl_FragColor=vec4(1.,.68,.12,.42);
    else {
      if(d>.06+.59*pow(1.-r,2.))discard;
      gl_FragColor=vec4(1.,.89,.44,.28);
    }`)
  field.material.uniforms={ready:{value:false}}
  field.material.fragmentShader='uniform bool ready;\n'+field.material.fragmentShader
  const core = starlight()
  core.name='carried-light'
  const target = disk(`
    vec2 q=abs(p);
    float star=sqrt(q.x)+sqrt(q.y);
    vec4 highlight=valid?vec4(1.,1.,.94,1.):vec4(1.,.32,.33,1.);
    if(!valid && abs(q.x-q.y)<.145 && max(q.x,q.y)<.5) gl_FragColor=vec4(1.,.96,.96,1.);
    else if(!valid && r<.79) gl_FragColor=vec4(.37,.05,.09,.96);
    else if(locked && star<.72) gl_FragColor=vec4(1.,.99,.77,1.);
    else if(locked && star<.87) gl_FragColor=vec4(.93,.51,.08,1.);
    else if(r>.94 || (r>.68 && r<.78)) gl_FragColor=vec4(.15,.15,.24,1.);
    else if(r>=.78 || (!locked && r<.24)) gl_FragColor=highlight;
    else if(locked) gl_FragColor=vec4(.09,.26,.28,.9);
    else discard;`)
  target.material.uniforms={valid:{value:true},locked:{value:false}}
  target.material.fragmentShader='uniform bool valid,locked;\n'+target.material.fragmentShader
  target.material.depthTest=false
  const dots = new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    depthWrite:false,depthTest:false,transparent:true,
    vertexShader:`
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = 5.;
      }`,
    fragmentShader:`
      void main(){
        float r=distance(gl_PointCoord,vec2(.5));
        if(r>.5) discard;
        gl_FragColor = r<.32 ? vec4(1.,1.,.88,1.) : vec4(.27,.12,.09,.68);
      }`
  }))
  const trail = new T.BufferAttribute(new Float32Array(3*48),3)
  dots.geometry.setAttribute('position',trail)
  dots.frustumCulled=false
  ;[field,shade,core,dots,target].forEach((mesh,i)=>{
    mesh.renderOrder=5+i
    root.add(mesh)
  })

  function update(light:Light, player:Player, floor:number, reduced=false, carrying=false, canPick=false) {
    const {mode,pos,path}=light
    const held = mode==='held'
    core.visible=mode!=='lost'
    // The simulation keeps a stolen light inside the chase hitbox. Show it
    // just over the thief's ears, clear of its face even when turning back.
    core.position.set(pos.x,pos.y+(carrying?1.35:mode==='stolen'?1.12:mode==='ground'?.36:0),pos.z)
    field.material.uniforms.ready.value=held || canPick
    field.visible=held || mode==='ground'
    field.position.set(pos.x,(held?player.y:pos.y)+.035,pos.z)
    field.scale.setScalar(held ? tuning.shield : tuning.radius)
    // A gap has no shadow. The mark contracts as the spirit climbs above a
    // reachable surface and stays on its actual height, even on a moving leaf.
    shade.visible=Number.isFinite(floor) && player.y>=floor-.1
    if(shade.visible){
      const contact=1-Math.min(.45,Math.max(0,player.y-floor)*.22)
      shade.position.set(player.x,floor+.087,player.z)
      shade.scale.set(.52*contact,1,.37*contact)
    }
    dots.visible=target.visible=path.length>0
    if(!path.length) return
    target.material.uniforms.valid.value=light.valid
    target.material.uniforms.locked.value=light.assisted
    target.scale.setScalar(light.assisted ? .94+(reduced?0:.045*Math.sin(light.charge*9)) : .59)
    const end=path[path.length-1]
    target.position.set(end.x,end.y+.06,end.z)
    const n=Math.min(trail.count,path.length)
    for(let i=0;i<n;i++){
      const p=path[Math.floor(i*path.length/n)]
      trail.setXYZ(i,p.x,p.y,p.z)
    }
    trail.needsUpdate=true
    dots.geometry.setDrawRange(0,n-1)
  }
  return {root,update}
}

type Vertex = [number,number,number]
export function lily(marsh=false){
  const root=new T.Group()
  const positions:number[]=[], folded:number[]=[], colors:number[]=[]
  function face(color:number, open:Vertex[], closed:Vertex[]=open){
    for(let i=0;i<3;i++){
      positions.push(...open[i])
      folded.push(...closed[i])
      colors.push(color>>16,(color>>8)&255,color&255)
    }
  }
  const polar=(a:number,r:number,h:number):Vertex=>[Math.sin(a)*r,h,Math.cos(a)*r]
  // A scalloped rim with a characteristic split and a vein on each lobe.
  for(let i=0;i<15;i++){
    const a=i*Math.PI/8-.27
    const b=a+Math.PI/8
    const center:Vertex=[0,.026,0]
    const left=polar(a,.85,.01),right=polar(b,.85,.01)
    const mid=polar((a+b)/2,.91,.04)
    const vein=polar(a+.044,.82,.022)
    const inner=polar((a+b)/2,.8,.045)
    face(0xc1de68,[center,left,vein])
    face(0x357955,[center,vein,inner])
    face(0x6da943,[center,inner,right])
    face(0xa6ce4f,[inner,right,mid])
    face(0xc1de68,[vein,inner,mid])
    face(0x397c53,[left,mid,polar(a,.83,-.085)])
    face(0x245c4c,[right,mid,polar(b,.83,-.085)])
    const fork=polar(a+.021,.51,.047)
    face(0x87bf54,[fork,polar(a+.23,.75,.052),polar(a+.04,.6,.052)])
    if(i%3===0)face(0xe6fcbb,[fork,polar(a+.089,.55,.064),polar(a+.12,.49,.058)])
  }
  // Forked ribs and a dark, rolled edge. Include every rib in the pad pose,
  // even when its highlight sits above a folding petal's base.
  for(let i=0;i<15;i++){
    const a=i*Math.PI/8-.27,b=a+Math.PI/8
    const k=(a+b)/2
    face(marsh?0x256252:0x4e8846,[polar(a,.26,.056),polar(k,.84,.062),polar(b,.68,.055)])
    face(marsh?0x65c897:0x96c755,[polar(k,.34,.076),polar(k+.065,.68,.074),polar(b,.76,.075)])
    face(marsh?0xe1f090:0xffec8c,[polar(a,.45,.078),polar(a,.84,.062),polar(a+.052,.63,.073)])
    face(0x173f41,[polar(a,.85,.01),polar(k,.91,.04),polar(k,.9,-.09)])
    face(0x285048,[polar(k,.9,-.09),polar(a,.86,-.076),polar(a,.85,.01)])
    if(i%2===0)face(0xc8facb,[polar(k,.71,.082),polar(k+.069,.76,.084),polar(k-.035,.794,.084)])
  }
  const petalsStart=positions.length/3
  // One set of petal faces interpolates from a tight pink bud to a bloom.
  for(let i=0;i<13;i++){
    const outer=i<8
    const a=outer?i*Math.PI/4:i*Math.PI*.4
    function petal(open:boolean) {
      const shoulder=open?(outer?.35:.19):.19
      const h=open?(outer?.13:.21):.22
      const base:Vertex=[0,.045,0]
      const left=polar(a-.45,shoulder,h),right=polar(a+.45,shoulder,h)
      const tip=polar(a,open?(outer?.55:.31):.04,open?(outer?.21:.34):.54)
      const ridge=polar(a,shoulder*.92,h+.09)
      const lip=polar(a+.06,open?(outer?.47:.27):.085,open?(outer?.235:.37):.51)
      return [[base,left,ridge],[base,ridge,right],[ridge,left,lip],[ridge,lip,right],[left,tip,lip],[lip,tip,right]]
    }
    const open=petal(true),closed=petal(false)
    const palette=outer?[0xa6366c,0xd74c7e,0xf697ad,0xffd0c6,0xd85688,0xffabd3]
      :[0xe56488,0xfa8999,0xffebdf,0xffc1bb,0xf26d94,0xffdfc5]
    palette.forEach((color,j)=>face(color,open[j],closed[j]))
    face(i%2?0xffc141:0xfff999,[polar(a,.127,.26),polar(a+.62,.127,.26),[0,.38,0]])
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('folded',new T.Float32BufferAttribute(folded,3))
  geometry.setAttribute('paint',new T.Uint8BufferAttribute(colors,3,true))
  const uniforms={drift:{value:0},openness:{value:0},brightness:{value:1},warning:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 folded,paint;
      varying vec2 leafPose;
      varying vec3 rgb;
      uniform float openness,warning,drift;
      void main(){
        rgb=paint;
        leafPose=position.xz;
        // Fold only the flower in warning. The pad stays full width for as
        // long as it is safe to stand on, even with reduced effects enabled.
        bool pad=gl_VertexID<${petalsStart};
        float fold=pad?0.:warning*.78;
        vec3 p=mix(folded,position,openness*(1.-fold));
        if(pad){
          p.xz*=.414+.586*openness;
          if(warning>.5 && length(position.xz)>.81)rgb=vec3(1.,.64,.22);
        }
        p.y+=drift*position.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:bayer+`
      uniform float brightness;
      varying vec2 leafPose;
      varying vec3 rgb;
      void main(){
        vec3 c=rgb*brightness;
        vec2 leaf=floor(leafPose*36.)/36.;
        float r=length(leaf);
        if(r>.22 && brightness<=1.){
          float branch=fract((atan(leaf.y,leaf.x)+.09*r)*2.5465);
          float ribs=abs(branch-.5);
          if(ribs<.042 || fract(10.*r+1.76*ribs)<.081)c*=vec3(1.09,1.14,1.03);
          vec2 dew=fract(leaf*vec2(3.,4.)+floor(leaf.y*4.)*.39);
          if(length(dew-.52)<.13)c=mix(c,vec3(.69,.96,.84),dew.y>.52?.72:.23);
        }
        if(brightness>1. && pattern()<.18) c=mix(c,vec3(1.,.95,.64),.64);
        gl_FragColor=vec4(c,1.);
      }`
  })
  root.add(new T.Mesh(geometry,material))
  root.scale.set(tuning.budRadius/.9,1,tuning.budRadius/.9)
  function update(bud:Pick<Bud,'x'|'y'|'z'|'openness'|'blinking'>,time:number,reduced=false){
    const open=bud.openness
    uniforms.drift.value=reduced?0:.033*Math.sin(time*2+bud.x)
    uniforms.openness.value=open
    uniforms.warning.value=bud.blinking?1:0
    uniforms.brightness.value=bud.blinking?1.12:.88+open*.12
    root.position.set(bud.x,bud.y-(1-open)*(.49+(reduced?0:.023*Math.sin(time*3+bud.x))),bud.z)
  }
  return {root,update}
}
