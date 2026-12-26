import * as T from 'three'
import { breeze } from '../foliage'
import { bayer } from '../art'
import { gladeLight, type Grove } from './mesh'

// Quantized atmosphere and broken reflected light. All shader colors are sRGB.
const water=`
  vec2 p = world.xz;
  vec2 axis = vec2(p.x*.7+time*.23, p.y*2.);
  float sun = sin(axis.x+axis.y*.5)*.24+sin(axis.y*.7+sin(axis.x))*.22;
  float band = sin(p.y*12.+time*2.+sin(p.x*3.+time)*1.4);
  float glint = hash(floor(vec2(p.x*2.+time*.8,p.y*12.)));
  float d = sun + .16 * band + .16*glint + (pattern()-.5)*.1;
  vec3 c = d<-.18 ? colors[1] : d<.31 ? colors[2] : colors[3];
  float shore = p.y+.26*band+glint*.45;
  if(shore < -6.3+sin(axis.x)*.75) c = d<.2 ? colors[1] : colors[2];
  if(shore < -7.4) c = band<.5 ? colors[0] : colors[1];
  if (p.y>5.+sun*3.) c=mix(c,colors[0],.33);
  if (p.y>9.+band*.45) c=mix(c,colors[0],.51);
  if(p.y> -5.) c=mix(c,dapple(c,world,time),.67);
  float fringe=abs(shore-5.9-band*.3);
  if(fringe<.79 && glint<.61)c=mix(c,colors[0],.51);
  if(shore< -4. && glint<.71)c=mix(c,colors[0],.18);
  float ribbon = sin(p.y*31.+time*1.8+sin(p.x*2.2+time)*1.5);
  if (ribbon>.68 && sun>.2 && band>.0) c=colors[3];
  if (band>.72 && glint>.82) c=mix(colors[3],colors[4],.32);
  if (band>.87 && glint>.92) c=colors[4];
  if (BIOME==3 || BIOME==7){
    float light=abs(world.x-cameraPosition.x-5.)+band+glint;
    if(light<1.2 && ribbon>.32)c=colors[4];
  }
`

const air=`
  vec2 p=world.xy;
  float y=p.y+(pattern()-.5)*3.1+sin(p.x*.22)*.71;
  vec3 c=y>15.?colors[0]:y>10.?colors[1]:colors[2];
  float x=p.x*.16+time*.02;
  if(BIOME==3 || BIOME==7){
    float r=length(vec2(world.x-cameraPosition.x-9.,p.y-8.));
    if(r+pattern()*5.<7.)c=mix(colors[3],colors[2],.54);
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

export function skyAndWater(g:Grove,scene:T.Group,dawn?:{value:number}){
  const palette=(colors:number[])=>colors.map(c=>new T.Color(c).convertLinearToSRGB())
  function plane(geo:T.BufferGeometry,paint:string,colors:number[]){
    scene.add(new T.Mesh(geo,new T.ShaderMaterial({
      side:T.DoubleSide,defines:{BIOME:g.id,DAWN:dawn?(paint===air?1:2):0},
      uniforms:{...breeze,dawn:dawn??{value:0},colors:{value:palette(colors)},mountains:{value:palette(g.p.mountains)}},
      vertexShader:`varying vec3 world;
        void main(){
          world=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:bayer+gladeLight+`
        uniform float time,dawn;
        uniform vec3 colors[5],mountains[3];
        varying vec3 world;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*6315.3); }
        void main(){
          `+paint+`
          #if DAWN == 1
            float grain=pattern()-.5;
            vec3 light=mix(vec3(1.,.77,.5),vec3(.51,.82,.98),smoothstep(5.,19.,world.y+2.*grain));
            c=mix(c,light,dawn*.88);
            float sun=length(vec2(world.x-cameraPosition.x-5.,world.y-3.-8.*dawn));
            if(sun+grain*4.<6.)c=mix(c,vec3(1.,.79,.53),.58*dawn);
            if(sun<2.2)c=mix(c,vec3(1.,1.,.88),dawn);
          #elif DAWN == 2
            c=mix(c,c*vec3(1.5,1.42,1.08)+vec3(.13,.18,.21),dawn);
          #endif
          gl_FragColor=vec4(c,1.);
        }`
    })))
  }
  plane(new T.PlaneGeometry(g.end+96,90).translate(g.end/2,15,-37),air,[...g.p.sky,0])
  plane(new T.PlaneGeometry(g.end+64,45).rotateX(-Math.PI/2).translate(g.end/2,-.58,-3),water,g.p.water)
}
