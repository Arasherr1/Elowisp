import * as T from 'three'
import { bayer } from '../../art'
import { HorizonMotion } from './motion'
import type { Detail } from '../../quality'
import { palettes } from '../palette'
import { reliefTexture } from './relief'
import type { Profile } from './profiles'

export const color = (value:number) => new T.Color(value).convertLinearToSRGB()

export function lighting(p:Profile, stage:number, detail:Detail, dawn={value:0}, motion=new HorizonMotion(detail)) {
  return {
    time:motion.time, gust:motion.gust, progress:motion.progress, decorations:motion.decorations,
    dawn,stage:{value:stage}, detail:{value:detail},
    field:{value:reliefTexture()}, sky:{value:palettes[stage-1].sky.map(color)},
    stone:{value:p.stone.map(color)}, leaf:{value:p.foliage.map(color)},
    fogTint:{value:color(p.mist)}, sun:{value:new T.Vector2(...p.sun)}, wind:{value:p.clouds}
  }
}

export type Light = ReturnType<typeof lighting>
export const lightShader = bayer+`
  uniform sampler2D field;
  uniform int stage, detail;
  uniform vec3 sky[4], stone[3], leaf[2], fogTint;
  uniform vec2 sun;
  uniform float time, dawn, gust, decorations, progress, wind;
  varying vec3 world;
  float band(float v, float count) {
    return floor(v*count+.44+.12*pattern())/count;
  }
  vec3 morning(vec3 pigment, vec3 p, float exposure) {
    if(stage!=11 && stage!=15) return pigment;
    float edge = smoothstep(1.02,1.31,dawn+.049*p.y+.29*exposure);
    vec3 rose = pigment*vec3(1.37,1.06,1.02)+vec3(.13,.045,.03);
    vec3 lit = mix(rose,vec3(1.,.8,.56),.68*edge);
    return mix(pigment,lit,dawn*(.37+.63*exposure));
  }
`

export function rockMaterial(uniforms:Light) {
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 geology;
      varying vec3 world, slope;
      void main(){
        world=position;
        slope=geology;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
      }`,
    fragmentShader:lightShader+`
      varying vec3 slope;
      void main(){
        float layer=slope.x;
        float y=world.y;
        float depth=slope.z;
        vec2 p=world.xy+vec2(world.z*.24,world.z*.14);
        vec4 grain=texture2D(field,p*vec2(.055,.079));
        // Lean gullies downhill from the divide, widening as they descend.
        float tilt=sign(sun.x);
        vec2 rock=vec2(p.x+.59*depth*tilt+.41*grain.r+.17*grain.g, y-.15*world.z);
        vec4 seam=texture2D(field,rock*vec2(.094,.04));
        float nearRock=smoothstep(.1,1.8,layer);
        float wear=seam.g+.24*grain.b+.09*grain.a*nearRock;
        float inc=-tilt*slope.y/(1.+depth*.68)+1.38*seam.r-.67+.36*(grain.g-.38);
        float light=step(-.36,inc)*.47+step(.33,inc)*.53;
        float face=light*.78+step(.57,wear)*.22;
        if(wear<.23) face*=.48;
        if(depth<.12+.12*grain.b) face=max(face,.66+.34*light);
        vec3 c=mix(stone[0],stone[1],min(1.,face*1.75));
        c=mix(c,stone[2],max(0.,face*1.7-.95));
        float line=y+.12*world.x+.24*grain.r+.15*seam.b;
        bool snow=stage==6 || stage==11;
        bool cave=stage==5 || stage==10;
        if(snow){
          float cap=stage==6?5.15:5.7;
          float chute=abs(slope.y)/(1.+depth*.33)+1.8*seam.g;
          float ledge=step(cap+1.47*chute-light,y+.42*grain.b);
          vec3 snowColor=stage==6?vec3(.99,.97,1.):vec3(.89,.8,.94);
          c=mix(c,mix(stone[1],snowColor,.21+.79*light),ledge);
          if(layer>.5 && layer<1.5 && wear>.71)
            c=mix(c,vec3(.54,.81,.94),stage==6?.46:.21);
        }else if(stage==3 || stage==9 || cave){
          float strata=fract(line*.69+.24*seam.r+.13*grain.g);
          if(strata<.09)c*=.92-.14*nearRock;
          else if(strata>.89)c=mix(c,stone[2],.23);
        }
        if(!cave && (!snow || layer>1.5)){
          float green=step(abs(slope.y)/(1.+depth*.39)+.22*wear,.46+.32*layer);
          if(stage==3 || stage==9)green*=step(1.5,layer);
          float growth=grain.b+.37*grain.a-.21*depth;
          float value=light*.6+.33*step(.54,growth)+.12*step(.91,growth);
          vec3 grove=mix(leaf[0],leaf[1],value);
          if(stage==2){
            float furrow=fract((y+.27*grain.r+.27*world.z)*1.13);
            grove=mix(leaf[0],leaf[1],.33+.31*light+.19*step(.5,furrow));
            if(furrow<.11)grove*=.84;
          }
          c=mix(c,grove,green*min(1.,layer*.75));
        }
        if(detail==2 && layer>1.5 && grain.a>.88 && grain.b>.72)c*=1.05;
        float haze=layer<.5?.51:layer<1.5?.28:.105;
        float valley=1.-smoothstep(.2,4.,y);
        haze+=.20*valley+.08*step(.72,grain.r)*valley;
        if(stage==3 && layer<1.5)haze+=.14;
        if(snow)haze*=.62;
        vec3 air=cave?fogTint:mix(fogTint,sky[2],.23);
        c=mix(c,air,haze);
        if(stage==2 || stage==9){
          vec4 shade=texture2D(field,vec2(world.x*.025-time*.018*wind,world.y*.021));
          c*=1.-.1*step(.56,shade.r);
        }
        if(stage==6)c=mix(c,c*vec3(1.16,1.08,.97),progress*light);
        gl_FragColor=vec4(morning(c,world,face),1.);
      }`
  })
}
