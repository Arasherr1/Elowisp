import * as T from 'three'
import { pigmentTexture,surfaces,type Surface } from './pigments'
import { budget,type Detail } from './quality'
import type { Position } from '../game/player'

// Samples are in the bind pose. The major projection is selected per face,
// independently of the camera. At grazing angles fade ink before aliasing.
export const enamel=`
  uniform sampler2D engravings;
  uniform vec4 carried;
  uniform vec3 feet,beacon,accent;
  uniform float density;
  vec3 paint(vec3 c,vec3 bind,vec3 p,float id,float power){
    vec3 dx=dFdx(bind),dy=dFdy(bind);
    vec3 n=abs(cross(dx,dy));
    vec2 plane=n.y>max(n.x,n.z)?bind.xz:n.x>n.z?bind.zy:bind.xy;
    vec2 uv=plane*density;
    float weight=1.-smoothstep(.63,2.4,max(length(dx),length(dy))*density);
    float depth=1./gl_FragCoord.w;
    float nearInk=weight*(1.-smoothstep(23.,44.,depth));
    vec2 tile=vec2(mod(id,4.),floor(id*.25));
    vec2 brush=texture2D(engravings,(tile+fract(uv/128.))*.25).rg;
    float cut=(brush.r-.5)*nearInk;
    #if INK_TIER >= 2
      // A second scale of weathering breaks repeats on prominent walls.
      vec2 grain=texture2D(engravings,(tile+fract((uv.yx*.38+33.)/128.))*.25).rg;
      cut+=.26*(grain.r-.5)*weight;
    #endif
    vec3 face=cross(dFdx(p),dFdy(p));
    face*=inversesqrt(max(dot(face,face),1.e-18));
    float sun=dot(face,vec3(-.56,.71,.42));
    float band=sun<-.15?-.13:sun>.54?.075:0.;
    c*=1.+power*(.83*cut+band);
    c+=power*brush.g*nearInk*(.065+.12*step(.27,sun))*mix(accent,vec3(1.),.44);
    vec3 offset=p-feet;
    // Stamped directly on receiving faces. Never creates a floating disk.
    float contact=dot(offset.xz,offset.xz*vec2(1.45,2.7))+.95*abs(offset.y);
    if(contact<.29)c*=contact<.12?.56:.77;
    #if LAMP_TIER > 0
      vec3 reach=p-carried.xyz;
      float glow=clamp(1.-.145*dot(reach,reach),0.,1.)*carried.w;
      glow=floor(glow*glow*6.)/6.;
      c+=glow*(vec3(.118,.062,.017)+c*vec3(.31,.19,.04));
      #if LAMP_TIER > 1
        vec3 delta=p-beacon;
        float pool=clamp(1.-.036*dot(delta,delta),0.,1.);
        float rim=step(.72,1.-abs(dot(face,normalize(cameraPosition-p))));
        c+=accent*(.019*floor(pool*5.)+.047*rim*nearInk*brush.r);
      #endif
    #endif
    return c;
  }
`

// Scene ownership matters for both uniform lifetimes and GPU disposal. Home
// can replace a garden subtree independently, so never bind the shared sheet
// to that disposable group. Ember retains its own thermal light model.
export function illuminate(scene:T.Scene,detail:Detail,ultra:boolean,tint:number){
  const profile=budget(detail,false,ultra)
  const feet=new T.Vector3(),carried=new T.Vector4(),beacon=new T.Vector3(0,-100,0)
  const texture=pigmentTexture()
  const uniforms={engravings:{value:texture},density:{value:profile.texels},
    carried:{value:carried},feet:{value:feet},beacon:{value:beacon},accent:{value:new T.Color(tint)}}
  const seen=new Set<T.Material>()
  let source:T.Object3D|undefined
  function attach(obj:T.Object3D,inherited?:Surface){
    if(obj.userData.beacon)source=obj
    const id:Surface|undefined=obj.userData.surface??inherited
    if(obj instanceof T.Mesh && !seen.has(obj.material)){
      const m=obj.material
      if(m instanceof T.ShaderMaterial && m.userData.current){
        m.defines.CURRENT=profile.water
        m.defines.REFLECTIONS=profile.reflections
      }else if(m instanceof T.ShaderMaterial && m.userData.engraved){
        seen.add(m)
        Object.assign(m.uniforms,uniforms)
        m.defines.INK_TIER=profile.tier
        m.defines.LAMP_TIER=profile.lighting
      }else if(id && Object.hasOwn(surfaces,id) && m instanceof T.MeshBasicMaterial && !m.transparent && !(obj instanceof T.InstancedMesh)){
        seen.add(m)
        const compile=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
        // Retain a direct, enumerable texture reference for art.dispose().
        Object.assign(m,{engravings:texture})
        m.customProgramCacheKey=()=>key+'-engraved-'+profile.tier
        m.onBeforeCompile=(shader,renderer)=>{
          compile(shader,renderer)
          Object.assign(shader.uniforms,uniforms,{cell:{value:surfaces[id]}})
          const fields='varying vec3 inkPose,inkWorld;\n'
          shader.vertexShader=fields+shader.vertexShader.replace('#include <project_vertex>',`
            inkPose=position;
            inkWorld=(modelMatrix*vec4(transformed,1.)).xyz;
            #include <project_vertex>`)
          shader.fragmentShader=fields+`
            #define INK_TIER ${profile.tier}
            #define LAMP_TIER ${profile.lighting}
            uniform float cell;`+enamel+shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            diffuseColor.rgb=paint(diffuseColor.rgb,inkPose,inkWorld,cell,1.35);`)
        }
      }
    }
    for(const child of obj.children)attach(child,id)
  }
  attach(scene)
  return (player:Position,star?:Position)=>{
    feet.copy(player)
    if(star)carried.set(star.x,star.y,star.z,1)
    else carried.w=0
    if(source?.visible)source.getWorldPosition(beacon)
    else beacon.set(0,-100,0)
  }
}
