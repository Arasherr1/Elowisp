import * as T from 'three'
import { bayer } from '../art'
import type { Live } from '../live'
import type { Grove,Point } from '../biomes/mesh'

// Only the arches outlived this bathhouse. The same upper keystone
// appears at each call. Broken bays keep clear water above the route.
export function atrium(g:Grove) {
  for(const [x,z,h,r,breakAt] of [[2,-16,3.5,5,3],[15,-14,1.9,4.3,12],
    [26,-18,5.31,5.23,8],[37,-14,4.1,4.31,15],[51,-18,5.1,6.3,-5]]){
    for(const side of [-1,1]){
      const px=x+side*(r+.34)
      let last=-1
      for(const [i,height] of [.57,h*.69,h-.58,h-.21,h].entries()){
        const w=i===1?.43:i===2?.5:.66
        const point=(a:number,y:number):Point=>[px+w*a,y,z+.47*Math.cos(a*1.3)]
        for(const j of [-1,0])g.surface('stone',j===0?0x0a2b42:0x11465a,
          point(j,last),point(j+1,last),point(j+1,height),point(j,height))
        g.face(0x236076,point(-1,height),point(1,height),point(1,height-.077),point(-1,height-.077))
        last=height
      }
    }
    for(let j=0;j<20;j++){
      if(j>=breakAt&&j<breakAt+3)continue
      function arc(t:number,w:number,d:number):Point{
        const a=(j+t)*Math.PI/20
        return [x+(r+w)*Math.cos(a),h+(r+w)*Math.sin(a),z+d]
      }
      g.surface('stone',j%4===0?0x103950:0x0c314a,arc(0,0,0),arc(.96,0,0),arc(.96,.79,0),arc(0,.79,0))
      g.face(0x081f39,arc(0,0,-.51),arc(.96,0,-.51),arc(.96,0,0),arc(0,0,0))
      g.face(0x185268,arc(0,.08,.01),arc(.96,.08,.01),arc(.96,.19,.01),arc(0,.19,.01))
      if(j%3===0)g.face(0x35707b,arc(.5,.25,.02),arc(.73,.45,.02),arc(.5,.71,.02),arc(.27,.45,.02))
    }
  }
}

// Narrow, depth-tested cones of caustic light and pool mist. No screen
// quad. Keep the brightest values near the shaft source or the impact.
export function veils(v:Live,sea:boolean){
  if(v.detail===0)return
  const xyz:number[]=[],uv:number[]=[],tri:number[]=[]
  function veil(x:number,y:number,z:number,w:number,h:number,bend:number){
    const k=xyz.length/3
    xyz.push(x-w,y,z,x+w,y,z,x+bend-.4*w,y+h,z,x+bend+.4*w,y+h,z)
    uv.push(-1,0,1,0,-1,1,1,1)
    tri.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  if(sea){
    for(const x of [-5,4,13,19,28,39,51,56]){
      veil(x,.42,-7.41,2.17,14,-5.3)
      if(v.detail>1)veil(x+1.96,1,-7.61,.75,13,-5.3)
    }
  }else{
    for(const [x,z] of [[.26,-5.81],[14.11,-9.7],[25,-5.8],[41.97,-7.48],[48.18,-5.91]])
      veil(x,-.56,z,2.39,1.38,.33)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri)
  const m=new T.Mesh(g,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,defines:{OCEAN:Number(sea)},
    uniforms:{clock:v.clock,enabled:v.enabled,rise:v.rise},
    vertexShader:`
      varying vec3 q;
      void main(){
        q=vec3(uv,position.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 q;
      uniform float clock,enabled,rise;
      void main(){
        float ripple=sin(q.z*2.2+clock*.86+q.y*5.);
        float f=1.-abs(q.x);
        #if OCEAN==1
          f=f*f*(.18+q.y)*(.8+.21*ripple+.31*rise);
        #else
          f*=max(0.,1.-q.y*(1.25+.27*ripple))*3.;
        #endif
        float tint=floor(f*6.+pattern())*.029;
        if(tint<.001||enabled<.5)discard;
        gl_FragColor=vec4(.22,.81,.97,tint);
      }`
  }))
  m.name=sea?'water-shafts':'spring-mist'
  v.root.add(m)
}
