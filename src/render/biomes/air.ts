import * as T from 'three'
import { breeze } from '../foliage'
import { bayer } from '../art'
import type { Grove } from './mesh'

const air=`
  vec2 p=world.xy;
  float y=p.y+(pattern()-.5)*.65+sin(p.x*.22)*.71;
  float stepY=floor(clamp((y-6.)*.75,0.,10.))*.1;
  vec3 c=stepY<.5?mix(colors[2],colors[1],stepY*2.):mix(colors[1],colors[0],stepY*2.-1.);
  float x=p.x*.16+time*.02;
  if(BIOME==3 || BIOME==7){
    float r=length(vec2(world.x-cameraPosition.x-9.,p.y-8.));
    if(r<7.)c=mix(c,colors[3],.075*floor(max(0.,7.-r+.55*pattern())));
    if(r<2.65)c=colors[3];
  }
  if(BIOME==4 || BIOME==5 || BIOME==7){
    if(hash(floor(p*4.))>.997)c=colors[3];
  } else {
    float h=sin(x*2.)*.9+sin(x*4.)*.33;
    float cloud=p.y+1.55*sin(x*.8);
    float billows=sqrt(abs(sin(x*5.1)))*.86+abs(sin(x*11.))*.32;
    float top=7.8+1.7*sin(x*1.5)+h+billows;
    if (cloud>6.9+h*.45 && cloud<top)
      c=cloud<7.5+h*.55+billows*.31 ? mix(colors[3],colors[1],.35) : colors[3];
    if(cloud>6.4 && cloud<6.6 && sin(x*5.-.8)>.51)c=colors[3];
    float cirrus=p.y+1.6*sin(x*.53)+.33*sin(x*3.);
    if(cirrus>12.5 && cirrus<12.5+sin(4.*x)*.66)c=mix(colors[3],colors[2],.4);
  }
  float ridge=3.+sin(p.x*.21)*2.+sin(p.x*.66)*.46;
  float haze=hash(floor(vec2(p.x*4.,0.)));
  if(p.y<ridge+.15*haze)c=mountains[0];
  if(p.y<ridge-1.5+.67*sin(p.x*.51))c=mountains[1];
`

export function sky(g:Grove,scene:T.Group,dawn?:{value:number}){
  const palette=(colors:number[])=>colors.map(c=>new T.Color(c).convertLinearToSRGB())
  const geo=new T.PlaneGeometry(g.end+96,90).translate(g.end/2,15,-37)
  scene.add(new T.Mesh(geo,new T.ShaderMaterial({
    defines:{BIOME:g.id,DAWN:dawn?1:0},
    uniforms:{...breeze,dawn:dawn??{value:0},colors:{value:palette(g.p.sky)},mountains:{value:palette(g.p.mountains)}},
    vertexShader:`varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      uniform float time,dawn;
      uniform vec3 colors[4],mountains[3];
      varying vec3 world;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*6315.3); }
      void main(){
        ${air}
        #if DAWN == 1
          float grain=pattern()-.5;
          vec3 light=mix(vec3(1.,.77,.5),vec3(.51,.82,.98),smoothstep(5.,19.,world.y+.68*grain));
          c=mix(c,light,dawn*.88);
          float sun=length(vec2(world.x-cameraPosition.x-5.,world.y-3.-8.*dawn));
          if(sun+grain*1.15<6.)c=mix(c,vec3(1.,.79,.53),.58*dawn);
          if(sun<2.2)c=mix(c,vec3(1.,1.,.88),dawn);
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  })))
}
