import * as T from 'three'
import { bayer, random } from './art'
import { moth } from './models/moth'
import { lily } from './magic'

function ripples() {
  const plane = new T.PlaneGeometry(18,18).rotateX(-Math.PI/2)
  const ring = new T.Mesh(plane,new T.ShaderMaterial({
    uniforms:{age:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 ground;
      void main(){
        ground=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      varying vec2 ground;
      uniform float age;
      void main(){
        float d=length(ground)-age*3.6;
        float strength=(1.-age*.4)*max(0.,1.-abs(d)*.9);
        if(pattern()>strength)discard;
        gl_FragColor=vec4(1.,.78,.33,abs(d)<.09?.83:.35);
      }`
  }))
  ring.position.set(.9,.115,1.1)
  ring.visible=false
  return ring
}

function sprouts(time:{value:number}){
  const positions:number[]=[],colors:number[]=[]
  const rand=random(821)
  for(let i=0;i<38;i++){
    const x=1.97+rand()*1.29,z=1+rand()*1.87
    const h=.21+rand()*.39,lean=(rand()-.54)*.59
    for(const side of [-1,1]){
      positions.push(x,0,z,x+lean*.54+side*.093,h*.6,z,x+lean,h,z-.06)
      const pigment = side===1 ? 0xd2d96e:0x60b66f
      for(let j=0;j<3;j++)colors.push(pigment>>16,(pigment>>8)&255,pigment&255)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('tint',new T.Uint8BufferAttribute(colors,3,true))
  return new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{time},side:T.DoubleSide,
    vertexShader:`
      uniform float time;
      varying vec3 rgb;
      attribute vec3 tint;
      void main(){
        vec3 p=position;
        p.x+=p.y*.31*sin(time*2.6+p.z*5.);
        rgb=tint*(p.y>.35?1.:.62);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 rgb;
      void main(){gl_FragColor=vec4(rgb,1.);}`
  }))
}

export function awakening(unlocked:number) {
  const root=new T.Group(),time={value:0}
  const pulse=ripples()
  root.add(pulse)
  const motes:T.Vector3[]=[]
  const rand=random(91)
  if(unlocked>1){
    // Use the open water lily from the river, with a cooler nocturnal palette.
    const bloom=lily().root.children[0] as T.Mesh
    const geo=bloom.geometry
    const paint=geo.getAttribute('paint')
    const rgb:number[]=[]
    for(let i=0;i<paint.count;i++){
      const color=paint.getX(i)<paint.getY(i)?0x226459:paint.getX(i)>.94?0xfffacc:0x75ceca
      new T.Color(color).toArray(rgb,i*3)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const flowers=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),9)
    const pose=new T.Object3D()
    for(let i=0;i<flowers.count;i++){
      const a=i*2.4,r=.32+.085*i
      pose.position.set(-1.35+r*Math.cos(a),.105,1.6+r*Math.sin(a))
      pose.scale.setScalar(.24+rand()*.16)
      pose.rotation.y=a
      pose.updateMatrix()
      flowers.setMatrixAt(i,pose.matrix)
    }
    root.add(flowers)
    for(let i=0;i<15;i++)motes.push(new T.Vector3(-2.34+rand()*2,.28+rand()*1.1,.74+rand()*1.67))
  }
  if(unlocked>2){
    root.add(sprouts(time))
    for(let i=0;i<19;i++)motes.push(new T.Vector3(1.78+rand()*1.59,.36+rand()*1.26,1+rand()*1.7))
  }
  if(motes.length){
    const geometry=new T.BufferGeometry().setFromPoints(motes)
    root.add(new T.Points(geometry,new T.ShaderMaterial({
      uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float time;
        varying vec3 light;
        void main(){
          float a=time*.9+float(gl_VertexID)*3.7;
          vec3 p=position+.21*vec3(cos(a),sin(a*1.3),sin(a));
          bool warm=p.x>0.;
          light=warm?vec3(1.,.73,.18):vec3(.58,1.,.86);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          gl_PointSize=(warm?6.:10.)+3.*sin(a);
        }`,
      fragmentShader:bayer+`
        varying vec3 light;
        void main(){
          float r=distance(gl_PointCoord,vec2(.5))*2.;
          if(r>.22 && pattern()>max(0.,.52-r*.55))discard;
          gl_FragColor=vec4(light,r<.22?1.:.38);
        }`
    })))
  }
  const friend=unlocked>3?moth(.84):null
  if(friend){
    friend.root.scale.setScalar(.38)
    root.add(friend.root)
  }
  function update(seconds:number,waveAge:number) {
    time.value=seconds
    pulse.visible=waveAge>=0&&waveAge<2.5
    if(pulse.visible)pulse.material.uniforms.age.value=waveAge
    if(friend){
      friend.root.position.set(-.6+Math.cos(seconds*.64)*.48,1.9+Math.sin(seconds*1.5)*.17,1.2+Math.sin(seconds*.64)*.28)
      friend.update(seconds,true)
    }
  }
  return {root,update}
}
