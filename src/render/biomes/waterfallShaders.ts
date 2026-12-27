import * as T from 'three'
import { bayer } from '../art'
import { breeze } from '../foliage'
import type { Detail } from '../quality'

// A flight-time coordinate follows each curved stream. Long folds keep
// their identity from lip to foot while shorter crests run past them.
const curtain=`
vec3 curtain(vec4 f,float kind){
  float u=f.x, t=f.y, height=f.z, seed=f.w;
  float run=t*sqrt(height);
  float slide=run-time*1.13;
  float eddy=sin(5.7*slide+seed+2.4*u);
  float across=u+(.009+.018*t)*eddy;
  float edge=abs(across);
  bool thread=kind>1.5;
  float x=across*(kind<.5?6.8:2.63)+seed;
  float fold=sin(x+.74*sin(.74*x-.54*run)+.26*eddy);
  float swell=sin(x*1.47+slide*4.29+.67*fold);
  float ribbon=sin(x*2.94+.44*eddy+run*.69);
  float rush=sin(6.4*(run-1.48*time)+1.82*fold+seed);
  float light=fold*.31+swell*.21+ribbon*.135+eddy*.195;
  float glint=sin(1.9*x+.38*swell+run*1.1);
  light+=.14*glint+.19*smoothstep(.63,.99,t);
  #if DETAIL > 0
    if(decorations>.5){
      float braid=sin(4.83*x+run*1.61+eddy+swell);
      light+=.105*braid+.137*rush;
      #if DETAIL > 1
        float spray=sin(10.5*slide+1.46*x+braid);
        light+=.15*spray*smoothstep(.56,.94,t);
        if(braid>.78 && rush>.57 && swell>.2)light+=.49;
      #endif
    }
  #endif
  float fringe=thread?.056+.089*rush+.13*eddy:smoothstep(.91,1.05,edge)*.5;
  if(thread && (rush+.7*eddy<-.56 || edge>.72+.19*swell) && t>.12 && t<.95)discard;
  if(t>.16 && pattern()<fringe)discard;
  // Dark rip channels, thin translucent edges, pearl rolling over the lip.
  light+=.21*step(.82,edge)+.43*(1.-smoothstep(.06,.27,t))-.12*sin(t*3.14);
  if(kind>.5)light+=.02;
  if(thread)light-=.15;
  vec3 c=light<-.65?vec3(.104,.22,.404):light<-.37?vec3(.139,.36,.561):
         light<-.09?vec3(.152,.478,.651):light<.23?vec3(.268,.617,.717):
         light<.54?vec3(.426,.77,.796):vec3(.67,.884,.887);
  if(light>.82 && rush>.51)c=vec3(.853,.956,.941);
  if(u<-.42 && light<.32)c=mix(c,vec3(.492,.42,.79),.33);
  float foot=height*(1.-t*t);
  float surge=(.31+.12*eddy+.104*rush+.025*pattern())*min(1.,height*.48);
  if(foot<surge)c=mix(c,vec3(.662,.874,.913),.54+.24*swell);
  else if(foot<surge*2. && ribbon>.28)c+=vec3(.16,.14,.138);
  return c;
}`

// Use the same coordinates for the upper plunge pool and the smaller
// surface wakes. Broken arcs move out through the reflected mineral bands.
const basin=`
vec3 basin(vec4 f,bool wake){
  vec2 q=f.xy/f.z;
  float phase=f.w;
  float spread=length(q*vec2(.73,1.19));
  float chop=sin(8.3*q.x+phase+sin(q.y*11.-2.3*time));
  float curl=sin(14.*q.y+chop+3.61*time+phase);
  float d=spread+.051*chop+.027*curl;
  float wave=sin(d*18.3-time*4.16+phase);
  float ripple=sin(d*28.2-time*3.66+.72*chop);
  float mirror=q.x+.12*curl+.046*wave;
  vec3 c=abs(mirror)<.62?vec3(.138,.388,.55):vec3(.086,.203,.374);
  if(abs(mirror)>.86)c=vec3(.269,.262,.517);
  if(wave+curl>.52)c+=vec3(.064,.135,.169);
  #if DETAIL > 0
    if(decorations>.5){
      d+=.056*sin(23.*q.x-2.53*time+curl)*sin(19.*q.y+chop);
      if(ripple>.58 && curl>-.29)c=mix(c,vec3(.24,.63,.74),.74);
      #if DETAIL > 1
        if(abs(mirror)>.83 && chop+curl>.76)c=vec3(.609,.537,.791);
        if(wave>.83 && ripple+curl>.29)c=vec3(.513,.805,.844);
      #endif
    }
  #endif
  // Small patches of submerged shale in the shallows.
  vec2 shale=vec2(abs(mirror)-.96,q.y-.57)*vec2(1.,1.61);
  if(dot(shale,shale)<.046)c=shale.y<-.082?vec3(.32,.54,.64):vec3(.14,.218,.41);
  float froth=(wake?.38:.489)+.061*wave+.025*curl;
  if(d<froth)c=chop+ripple>.19?vec3(.812,.94,.945):vec3(.546,.774,.858);
  else if(d<froth+.13 || (wave>.78 && d<.95 && chop>-.48))c=vec3(.332,.708,.769);
  else if(wake && (wave<.94 || curl<.1 || d>1.03))discard;
  if(d<.89 && ripple>.87 && curl>.15)c=vec3(.768,.918,.916);
  return c;
}`

export function torrentMaterial(quality:Detail,echo:boolean){
  return new T.ShaderMaterial({
    uniforms:breeze,side:T.DoubleSide,defines:{DETAIL:quality,ECHO:Number(echo)},
    vertexShader:`
      attribute vec4 flow;
      attribute float kind;
      varying vec4 f;
      varying float layer;
      void main(){
        f=flow;
        layer=kind;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:bayer+`
      uniform float time,decorations;
      varying vec4 f;
      varying float layer;
    `+curtain+basin+`
      void main(){
        vec3 c;
        if(layer>2.5)c=basin(f,layer>3.5);
        else c=curtain(f,layer);
        #if ECHO == 1
          c=c*vec3(.84,.78,.94)+vec3(.052,.016,.022);
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  })
}

export function sprayMaterial(){
  return new T.ShaderMaterial({
    uniforms:breeze,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 launch;
      attribute vec3 cycle;
      uniform float time,decorations;
      varying vec3 tint;
      varying float fog,alpha;
      void main(){
        if(decorations<.5){
          gl_Position=vec4(2.,2.,2.,1.);
          gl_PointSize=1.;
          return;
        }
        float age=fract(time*cycle.y+cycle.x);
        fog=launch.w;
        vec3 p=position+age*launch.xyz;
        p.y=position.y+launch.y*(fog>.5?age:launch.y<0.?age*age:4.*age*(1.-age));
        alpha=smoothstep(.0,.15,age)*(1.-smoothstep(.57,1.,age));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,(fog>.5?490.+age*370.:42.)*cycle.z/gl_Position.w);
        tint=mix(vec3(.33,.727,.849),vec3(.818,.944,.955),cycle.x);
      }`,
    fragmentShader:bayer+`
      varying vec3 tint;
      varying float fog,alpha;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        if(r>1.)discard;
        float a=alpha;
        if(fog>.5){
          if(pattern()>.66-.51*r)discard;
          a*=.28*(1.-r*r);
        }
        gl_FragColor=vec4(tint,a);
      }`
  })
}
