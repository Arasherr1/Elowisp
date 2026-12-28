import * as T from 'three'
import { bayer,random } from '../art'
import { tau,type Point } from '../biomes/mesh'
import type { Run } from '../../game/run'

type Paint=(tint:number,...vertices:Point[])=>void

// Small open cups for the garden and the shallows. A pair of folded shoulders
// catches a different light from the rim, even at a few pixels across.
export function cup(face:Paint,x:number,y:number,z:number,r:number,h:number,
                    shades:number[],count:number,offset=0){
  for(let i=0;i<count;i++){
    const a=tau*i/count+offset,b=tau*.51/count
    const at=(angle:number,d:number,v:number):Point=>[x+r*d*Math.cos(angle),y+h*v,z+r*d*Math.sin(angle)]
    const base=at(a,0,0),ridge=at(a,.59,.59),tip=at(a+.08,i%2?.88:1,i%3?.95:1.13)
    const left=at(a-b,.68,.38),right=at(a+b,.68,.45)
    face(shades[0],base,left,ridge)
    face(shades[1],base,ridge,right)
    face(shades[1],left,tip,ridge)
    face(shades[2],ridge,tip,right)
  }
}

// A blossom is one batch with a petal ID per vertex. The second pose folds the same
// vertices into a bud. The stem, leaves and stamens stay rooted as it opens.
export const blooms=[
  {name:'Dewdrop Bloom',colors:[0x215675,0x388cbb,0x60c4df,0x9deafa,0xe0ffff],count:6,core:0x82fff3},
  {name:'Amberheart Bloom',colors:[0x8e3929,0xcb5e24,0xe98432,0xffb542,0xffdc93],count:10,core:0xc6ed82},
  {name:'Crescent Bloom',colors:[0x52437f,0x777cbe,0x96b9ed,0xc8dbff,0xf9fcff],count:5,core:0xe2fcff},
  {name:'Memory Bloom',colors:[0x705ba8,0xa39eda,0xcad7f4,0xe5e8ef,0xfff8e9],count:7,core:0xffce65},
  {name:'Grotto Pearl',colors:[0x463782,0x5251be,0x5e8de6,0x85e2ff,0xebffff],count:9,core:0xffcff4},
  {name:'Weaver’s Rose',colors:[0x5d1745,0x951955,0xdf2263,0xff718c,0xffeede],count:11,core:0xffda89},
  {name:'Tidal Star',colors:[0x13596f,0x25afb0,0x78cafe,0xc79eff,0xe3fffa],count:6,core:0x72fff8},
  {name:'Cinder Lily',colors:[0x782749,0xc74326,0xee6919,0xffb33f,0xfffbd7],count:8,core:0xadffd0}
]

function corolla(stage:number){
  const bloom=blooms[stage-12]
  const outer=bloom?.count??8
  const xyz:number[]=[],bud:number[]=[],rgb:number[]=[],ids:number[]=[]
  const rand=random(811)
  let petal=-1
  const face:Paint=(color,...points)=>{
    for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
      const [x,y,z]=p
      xyz.push(x,y,z)
      if(petal>=0){
        const d=Math.hypot(x,y-.68,z)
        bud.push(x*.37,.57+d*1.08,z*.48)
      }else bud.push(x,y,z)
      rgb.push(color>>16,color>>8&255,color&255)
      ids.push(petal)
    }
  }
  // A tight rosette sits inside the collection circle. It belongs to the
  // flower mesh so neither the leaves nor pollen disclose the secret early.
  for(let i=0;i<7;i++){
    const a=i*tau/7
    const q=(r:number,w:number,y:number):Point=>[Math.cos(a)*r+Math.sin(a)*w,y,Math.sin(a)*r-Math.cos(a)*w]
    const tip=q(.42+i%3*.071,.04,.128+.046*(i%2))
    face(0x194f45,q(0,0,.03),q(.29,-.123,.092),tip)
    face(0x64ac66,q(0,0,.03),tip,q(.29,.123,.085))
    face(0xc5dc65,q(.12,0,.07),q(.21,-.03,.099),tip)
  }
  const stem=(u:number,side:number):Point=>[-.09*Math.sin(u*3.14)+side*(.027+.015*u),u*.7,-.022*u]
  for(let i=0;i<5;i++)for(const side of [-1,1]){
    face(side>0?0x9bc75e:0x197054,stem(i/5,side),stem(i/5,0),stem((i+1)/5,0),stem((i+1)/5,side))
  }
  for(const sign of [-1,1]){
    const base=stem(sign>0?.24:.12,0)
    const leaf=(u:number,v:number):Point=>[base[0]+sign*u*(sign>0?.55:.39),
      base[1]+u*.26+Math.sin(u*3.14)*.105+v*.108,.09*u+.13*v]
    for(let i=0;i<4;i++){
      const t=i/4,s=(i+1)/4
      for(const side of [-1,1]){
        face(side>0?0x60b861:0x14624e,leaf(t,0),leaf(t,side*Math.sin(t*Math.PI)),leaf(s,side*Math.sin(s*Math.PI)),leaf(s,0))
      }
      face(0xb7df73,leaf(t,.04),leaf(t,-.12),leaf(s,-.04),leaf(s,.03))
    }
  }
  // Tilt the calyx toward the path. The pale lip turns back at its edge,
  // leaving a dark seam underneath the overlapping inner whorl.
  const point=(a:number,d:number,w:number,h:number):Point=>{
    const rise=Math.cos(a)*d-Math.sin(a)*w
    return [Math.sin(a)*d+Math.cos(a)*w,.68+.83*rise+.56*h,-.56*rise+.83*h]
  }
  for(let i=0;i<outer+5;i++){
    petal=i
    const inner=i>=outer
    const a=(inner?(i-outer)*tau/5+.38:i*tau/outer)+rand()*.17
    const r=(inner?.293:.49)*(.87+.21*rand()),w=inner?.125:stage===12?.209:stage===14?.16:.155
    const shade=bloom?.colors??(inner?[0xba355e,0xef596f,0xff8c92,0xffbbb0,0xffceb3]:
      [0x912454,0xc5396c,0xeb567f,0xff92ac,0xffb6a4])
    const row=(u:number,b:number,h:number):Point[]=>[-1,0,1].map(j=>
      point(a+(stage===14?.93:.12)*u,u*r,j*w*b,h+(inner?.107:.01)+Math.abs(j)*.039*b))
    const rows=[row(.064,.05,-.04),row(.44,.66,.005),row(.79,1,.106),
      row(.965,stage===12?.78:.48,.147),row(1,stage===14?.025:.16,.103)]
    for(let k=0;k<4;k++)for(let j=0;j<2;j++){
      const tone=k===3?2:k+j+(i%3===0||inner?1:0)
      face(shade[tone],rows[k][j],rows[k][j+1],rows[k+1][j+1],rows[k+1][j])
    }
    if(i%2===0)face(shade[4],point(a+.096,r*.62,0,inner?.19:.086),rows[3][1],rows[2][2])
  }
  petal=-2
  const peak=point(0,stage===12?.265:0,0,stage===12?.39:.303)
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=tau*(i+1)/12
    face(0xe57727,point(a,.163,0,.139),point(b,.163,0,.139),point(b,.124,0,.246),point(a,.124,0,.246))
    face(bloom?.core??(i%3?0xffc339:0xffea78),peak,point(a,.124,0,.246),point(b,.124,0,.246))
    const d=.09+rand()*.068,h=.27+rand()*.05
    face(0xfff5b0,point(a,d-.03,0,h),point(a,d,.03,h),point(a,d+.023,0,h),point(a,d,-.029,h))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('bud',new T.Float32BufferAttribute(bud,3))
  geometry.setAttribute('pigment',new T.Uint8BufferAttribute(rgb,3,true))
  geometry.setAttribute('petal',new T.Int8BufferAttribute(ids,1))
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.86,0),2.4)
  return geometry
}

export function blossom(run:Pick<Run,'time'|'flower'|'revealed'|'level'>){
  const root=new T.Group()
  root.position.copy(run.level.flower)
  const variant=run.level.number+(run.level.journey==='depths'?4:0)
  root.name=blooms[variant-12]?.name??'Rose'
  root.visible=false
  const uniforms={opening:{value:1},scatter:{value:0},age:{value:0}}
  const mesh=new T.Mesh(corolla(variant),new T.ShaderMaterial({
    side:T.DoubleSide,uniforms,
    vertexShader:`
      attribute vec3 bud,pigment;
      attribute float petal;
      varying vec3 rgb;
      uniform float opening,scatter,age;
      void main(){
        float a=petal*2.4;
        float t=smoothstep(0.,1.,opening*1.25-.22*step(7.5,petal));
        vec3 p=mix(bud,position,t);
        if(petal>=0.){
          float spin=scatter*(2.8+sin(a)*3.);
          vec2 v=p.xy-vec2(0.,.68);
          p.xy=vec2(0.,.68)+mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*v*(1.-scatter);
          p+=scatter*vec3(1.44*sin(a)+.4,2.15+cos(a)-1.6*scatter,.87*cos(a));
        }else if(petal< -1.5){
          p=mix(vec3(0.,.68,0.),p,t*(1.-scatter));
        }else p*=1.-smoothstep(0.,.36,scatter);
        p.x+=.053*sin(age*1.61)*p.y;
        p.y*=1.+.024*sin(age*2.55);
        rgb=pigment;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:bayer+`
      varying vec3 rgb;
      uniform float scatter;
      void main(){
        if(scatter>.59 && pattern()<(scatter-.59)*2.44)discard;
        gl_FragColor=vec4(rgb,1.);
      }`
  }))
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(10*3),3))
  dust.boundingSphere=mesh.geometry.boundingSphere
  const pollen=new T.Points(dust,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float age,opening,scatter;
      varying float halo,fade;
      void main(){
        float i=float(gl_VertexID),a=i*2.4+age*.51;
        float f=fract(i*.73+age*.37);
        vec3 p=vec3(0.,.84,.28);
        halo=step(i,.5);
        fade=opening*(1.-scatter);
        if(i>.5){
          p+=vec3(cos(a)*(.51+scatter),f*.96-.26+scatter,sin(a)*.28);
          fade*=sin(f*3.14);
        }
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=halo>.5?970./gl_Position.w:1.+2.*fade;
      }`,
    fragmentShader:bayer+`
      varying float halo,fade;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        if(r>1. || (halo>.5 && pattern()>.32*(1.-r)))discard;
        gl_FragColor=vec4(1.,.76,.25,fade*(halo>.5?.37*(1.-r):1.));
      }`
  }))
  root.add(mesh,pollen)
  let visible=run.revealed,owned=run.flower,opened=-Infinity,collected=-Infinity
  function update(reduced:boolean){
    const {time,revealed,flower}=run
    if(revealed && !visible)opened=time
    if(flower && !owned && revealed)collected=time
    visible=revealed
    owned=flower
    const elapsed=time-collected
    root.visible=revealed && (!flower || (!reduced && elapsed<.85))
    pollen.visible=root.visible && !reduced
    uniforms.age.value=reduced?0:time
    uniforms.opening.value=reduced?1:Math.min(1,(time-opened)/.54)
    uniforms.scatter.value=flower?Math.min(1,elapsed/.85):0
    return root.visible ? uniforms.opening.value*(1-uniforms.scatter.value) : 0
  }
  return {root,update}
}
