import * as T from 'three'
import { random } from '../../art'
import type { Live } from '../../live'
import type { EmberLight } from './director'

export const impact={x:50.1,y:-.545,z:-11.4}

// Only the final camera comes close enough to resolve the vesicles and
// little broken lips around individual plates. Reuse the relief atlas.
// Mirror the feather centre in the molten plane, then break the reflection
// into short, hot strokes. The cooling skin catches the retreating light.
export const gilding=`
  uniform vec3 landing,quill;
  uniform float contact,quiet,portal;

  float crest(float r,float width){
    return 1.-smoothstep(.0,width,abs(r));
  }
  vec3 touch(vec3 old,vec2 pos){
    vec2 at=pos-landing.xz;
    float reach=1.-smoothstep(2.4,5.2,length(at));
    if(reach<=0.)return old;
    float t=max(0.,contact);
    float drift=(1.-quiet)*clamp(contact,-2.,1.4);
    vec2 st=(floor(at*CLOSE_DENSITY)+.5)/CLOSE_DENSITY;
    // Plate boundaries stretch along the slow undertow, breaking the
    // regular cells into long river channels and shorter shear fractures.
    vec4 under=textureLod(relief,st*vec2(.026,.039)+.19-.002*drift,0.);
    vec2 run=mat2(.94,.34,-.34,.94)*st + (under.ga-.5)*vec2(.43,.23);
    vec4 reef=textureLod(relief,run*vec2(.082,.197)-.006*drift,0.);
    vec2 shear=(reef.ag-.5)*vec2(.038,.023);
    vec4 flake=textureLod(relief,run*vec2(.31,.57)+shear-vec2(.009,.017)*drift,0.);
    float edge=flake.r+.105*(reef.a-.5);
    float pore=flake.a;
    #if TIER > 0
      vec4 coal=textureLod(relief,st*vec2(.75,1.35)+shear*2.,0.);
      edge+=.065*(coal.a-.5);
      pore=.63*pore+.37*coal.g;
    #endif
    #if TIER > 1
      float sand=textureLod(relief,st*2.65+shear,0.).a;
      pore+=.21*(sand-.5);
      edge+=.034*(sand-.5);
    #endif
    #if TIER > 2
      pore+=.12*(textureLod(relief,st*vec2(4.1,6.2),0.).g-.5);
    #endif
    float fine=1.-smoothstep(.0,.09,edge);
    float pool=1.-smoothstep(.01,.43,reef.r+.37*(pore-.5)+.24*(flake.g-.5)+.49*(under.g-.5));
    float r=length(st);
    float radius=r+min(1.,r*2.)*((reef.g-.5)*.126+(pore-.5)*.061);
    float front=quiet>.5?1.05:(2.91*t/(.83+t));
    float settle=smoothstep(.0,.44,t)*(1.-smoothstep(front-.55,front+.22,radius));
    // Cool the area underneath the quill into little obsidian islands.
    float warmth=.058+.54*pool+.5*fine*(.34+.66*pool)+.23*(reef.b-.46)+.47*(pore-.49);
    warmth+=.12*step(.61,pore)*step(.09,edge)*step(edge,.14);
    vec3 c=metal(warmth,pore);
    vec3 glass=metal(.041+.42*fine*pool+.48*(pore-.52),pore+.2*(flake.b-.5));
    c=mix(c,glass,.95*settle);
    c=mix(c,old,.28-.13*settle);
    float h=max(0.,quill.y-landing.y);
    vec2 mirror=(quill.xz-landing.xz)+
      (cameraPosition.xz-quill.xz)*h/max(.01,cameraPosition.y-landing.y+h);
    vec2 reflected=st-mirror;
    reflected.x+=.26*(reef.a-.5)+.081*(pore-.5);
    float glint=1.-smoothstep(.02,.63,length(reflected*vec2(1.,.4)));
    glint*=smoothstep(.28,.67,flake.g)*(.18+fine+.92*pool);
    float glow=1.-smoothstep(.05,1.03,length(st-(quill.xz-landing.xz)));
    float gold=(glint+.39*glow)*(.94-.62*settle)/(1.+.29*h);
    gold+=portal*.36*pool*step(.51,pore)*crest(st.x-.4,1.85);
    // Leading and reflected wavelets fracture over the cooling crust.
    float wave=crest(radius-front,.126)+.67*crest(radius-front+.195,.045);
    wave*=smoothstep(.0,.08,t)*(1.-smoothstep(.68,1.66,t))*(1.-quiet);
    gold+=wave*(.47+pool*.45+fine*.65)+.39*fine*settle;
    c+=vec3(.76,.45,.085)*floor(gold*8.)*.125;
    if(gold>.71)c=mix(c,vec3(1.,.88,.48),.71);
    if(gold>1.04)c=vec3(1.,.94,.68);
    return mix(old,c,reach*smoothstep(-1.48,-.35,contact));
  }
`

// A single finite impulse. The larger beads fall back along parabolas,
// while fine sparks lift off the rim. Hidden before contact and on calm.
export function splash(v:Live,tier:number,light:EmberLight){
  const rng=random(30165),n=[20,32,50,68][tier]
  const seeds=Float32Array.from({length:n*3},rng)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  g.boundingSphere=new T.Sphere(new T.Vector3(),2.7)
  const scale={value:1},size=new T.Vector2()
  const drops=new T.Points(g,new T.ShaderMaterial({
    uniforms:{contact:light.contact,scale},
    vertexShader:`
      uniform float contact,scale;
      varying vec2 hot;
      void main(){
        float a=position.x*6.283185,seed=position.y;
        float spark=step(.63,position.z);
        float t=clamp((contact-.12*seed)/(.32+.38*position.z+.47*spark),0.,1.);
        float r=.12+t*(.52+seed*.92)+.15*position.z;
        float y=mix(4.*t*(1.-t)*(.1+seed*.48),t*(.63+seed*.93),spark);
        vec3 loc=vec3(cos(a)*r,.018+y,sin(a)*r);
        vec4 view=modelViewMatrix*vec4(loc,1.);
        gl_Position=projectionMatrix*view;
        float extent=smoothstep(.0,.08,t)*(1.-smoothstep(.58,1.,t));
        hot=vec2(extent,seed);
        gl_PointSize=clamp(scale*(9.+10.*seed-6.2*spark)*extent/max(1.,-view.z),1.,17.);
      }`,
    fragmentShader:`
      varying vec2 hot;
      void main(){
        vec2 d=gl_PointCoord-.5;
        if(hot.x<.1||abs(d.x)*1.25+abs(d.y)>.51)discard;
        float k=hot.x+.3*hot.y-.9*d.y;
        vec3 c=k<.55?vec3(.63,.12,.07):k<.91?vec3(1.,.42,.07):vec3(1.,.91,.51);
        gl_FragColor=vec4(c,1.);
      }`
  }))
  drops.onBeforeRender=renderer=>{
    renderer.getDrawingBufferSize(size)
    scale.value=Math.min(size.x,size.y)/360
  }
  drops.position.copy(impact)
  drops.name='Quill cinders'
  drops.visible=false
  v.root.add(drops)
  return ()=>{
    drops.visible=light.quiet.value===0 && light.contact.value>0 && light.contact.value<1.3
  }
}
