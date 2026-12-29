import * as T from 'three'
import { bayer } from '../../art'
import type { Depths } from '../../../game/depths'
import { reliefTexture } from '../../biomes/background/relief'
import type { Live } from '../../live'
import type { EmberLight } from './director'
import { ramparts } from './geology'

// The cave roof sits behind every shot including the low-angle ascent.
// Stretch the plane to the far clip, then intersect each viewing ray with
// the distant wall. Only uncovered pixels pay for the drifting smoke.
const vaultVertex=`
  varying vec3 ray;
  void main(){
    vec3 slope=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    ray=slope*mat3(viewMatrix);
    gl_Position=vec4(position.xy,1.,1.);
  }
`

const air=bayer+`
  uniform sampler2D noiseTile;
  uniform float dawn,pulse,fire,clock,restore;
  float band(float x,float levels){
    return floor(x*levels+.39+.22*pattern())/levels;
  }
  vec3 fumes(float heat){
    vec3 cold=mix(vec3(.105,.057,.13),vec3(.34,.19,.283),smoothstep(.01,.52,heat));
    vec3 red=mix(cold,vec3(.68,.25,.19),smoothstep(.49,1.18,heat));
    vec3 gold=mix(vec3(.32,.123,.22),vec3(1.,.688,.32),smoothstep(.05,.84,heat));
    return mix(red,gold,dawn);
  }
`

const vaultFragment=air+`
  varying vec3 ray;
  void main(){
    vec2 p=cameraPosition.xy+ray.xy*((cameraPosition.z+48.)/max(.41,-ray.z));
    vec2 uv=p*vec2(.015,.036);
    float t=clock*.0046;
    vec4 plume=texture2D(noiseTile,uv-vec2(t,t*.36));
    float smoke=.62*plume.r+.24*plume.g+.14*plume.b;
    #if TIER > 0
      vec2 shear=uv*vec2(-1.77,1.52)+vec2(.74*t,-t);
      vec4 steam=texture2D(noiseTile,shear+plume.r*.08);
      smoke=smoke*.74+.26*steam.r;
    #endif
    float height=p.y+smoke*5.-8.;
    float vent=1.-smoothstep(1.,23.,abs(p.x-50.));
    float sky=1.-smoothstep(-2.,23.+19.*vent+11.*dawn,height);
    float heat=sky*(.53+.18*vent+.16*fire+.055*pulse)+.48*(smoke-.49);
    vec3 c=fumes(band(heat,17.));
    #if TIER > 1
      float rays=texture2D(noiseTile,vec2((p.x+p.y*.26)*.057-t,.25+p.y*.0016)).r;
      c+=vec3(.093,.049,.022)*band(smoothstep(.52,.88,rays)*sky,4.);
    #endif
    gl_FragColor=vec4(c,1.);
  }
`

const cliffVertex=`
  attribute vec4 rock;
  varying vec3 p;
  varying vec4 ink;
  void main(){
    p=position;
    ink=vec4(rock.rgb/255.,rock.a);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`

// The same nearest-filtered tile as the outdoor ridges is cut along two
// oblique fault systems here. Ashlar is dressed across the grain. Light
// in the windows and along the bridges advances from the sanctuary.
const cliffFragment=air+`
  varying vec3 p;
  varying vec4 ink;
  void main(){
    vec2 uv=vec2(p.x-.33*p.z+.06*p.y,p.y+.27*p.z);
    vec4 n=texture2D(noiseTile,uv*vec2(.126,.064));
    vec3 c=ink.rgb;
    float distanceFog=smoothstep(17.,45.,-p.z);
    float rumble=abs(p.x-50.);
    float wave=fire*smoothstep(0.,.33,fire+.31-rumble*.014);
    float front=pulse*(1.-smoothstep(0.,6.,abs(rumble-26.*pulse)));
    if(ink.a<.5){
      float cut=n.r+.31*n.g+.17*n.b;
      float light=step(.57,cut)*.45+step(.94,cut)*.55;
      c*=.75+.43*light;
      #if TIER > 0
        vec2 q=vec2(uv.x+.34*n.r-.09*n.b,uv.y-uv.x*.22);
        vec4 fault=texture2D(noiseTile,q*vec2(.45,.24));
        float shelf=fract(q.y*.94+.23*n.r+.11*fault.g);
        c*=shelf<.12?.78:shelf>.899?1.14:1.;
        if(fault.g<.046 && n.r<.34)c*=.66;
        if(fault.r>.78 && n.g<.135){
          c+=vec3(.2,.043,.006)*(.39+wave+front);
        }
        #if TIER > 2
          // Short cracks along the tops of individual plates.
          if(shelf>.83 && fault.b>.73)c+=vec3(.067,.026,.016);
        #endif
      #else
        // Retain the broken strata of the vault in the lowest preset.
        float shelf=fract(uv.y*.86-uv.x*.16+.31*n.r+.15*n.g);
        c*=shelf<.11?.72:shelf>.92?1.18:1.;
      #endif
      if(p.y>8.){
        float vein=fract(uv.x*.72+n.r*.44+.085*n.g);
        if(vein<.048)c*=.52;
        if(vein>.932 && n.g>.53)c+=vec3(.19,.043,.016)*(.44+wave);
      }
    }else if(ink.a<1.5){
      vec2 wall=vec2(1.47*p.x,3.1*p.y)+n.b*.11;
      vec2 joint=fract(wall+vec2(.5*floor(wall.y),0.));
      if(joint.y<.12||joint.x<.095)c*=.68;
      else if(joint.y>.9)c*=1.18;
    }else{
      float lit=step(fract(p.x*.36),restore);
      c=mix(c*.64,vec3(.94,.48,.19),clamp(.31*lit+.82*wave+.74*front,0.,1.));
    }
    float ash=1.-smoothstep(-.52,4.8,p.y+n.r*1.36);
    float falloff=1.-smoothstep(1.,16.,abs(p.y-5.));
    vec3 veil=fumes(band(.22+.33*falloff+.18*ash+.13*n.r+.12*wave,16.));
    float mist=.08+distanceFog*.49+.18*ash;
    c=mix(c,veil,mist);
    c+=vec3(.115,.029,.011)*band(.57*ash+.51*front+.33*wave,5.);
    c+=vec3(.2,.074,.012)*dawn*(.33+.67*distanceFog);
    gl_FragColor=vec4(c,1.);
  }
`

export function kingdom(v:Live,_d:Depths,scene:T.Scene,tier:number,power:EmberLight){
  scene.background=new T.Color(0x1c1021)
  const noiseTile=reliefTexture()
  noiseTile.name='Caldera fault and smoke'
  const uniforms={noiseTile:{value:noiseTile},clock:v.clock,restore:v.rise,
    dawn:power.dawn,pulse:power.pulse,fire:power.fire}
  const defines={TIER:tier}
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,defines,vertexShader:vaultVertex,fragmentShader:vaultFragment,depthWrite:false
  }))
  sky.name='Caldera smoke vault'
  sky.frustumCulled=false
  sky.renderOrder=50
  v.root.add(sky)
  const material=new T.ShaderMaterial({
    uniforms,defines,vertexShader:cliffVertex,fragmentShader:cliffFragment,side:T.DoubleSide
  })
  ramparts(v.root,material,tier)
}
