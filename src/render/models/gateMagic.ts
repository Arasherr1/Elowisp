import { bayer } from '../art'

// Local coordinates keep the cut lines and the horizon still during a camera
// orbit. The screen-space threshold is used only between adjacent tone steps.
export const portalFragment=bayer+`
uniform float brightness,time,decorations,energy,motif,detail,route;
uniform vec3 tones[5];
varying float nearGate;
varying vec3 rgb;
varying float kind;
varying vec3 local;
const float tau=6.283185307;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float cut(float x,float d){
  return floor(7.*clamp(x,0.,1.)+.39+.23*d)/7.;
}
float band(float x,float w){return 1.-step(w,abs(x));}
vec3 opening(vec2 p,float phase,float d,float approach){
  vec3 night=tones[0]*.55, deep=tones[1],body=tones[2],lit=tones[3],shine=tones[4];
  float y=p.y,x=p.x;
  bool sun=motif<.5, rose=motif>1.5;
  // The back sky, a bright seam at the horizon and two receding banks.
  float horizon=.386;
  vec2 q=vec2(x,(y-.655)*1.87);
  float r=length(q);
  float halo=cut(1.-1.69*r,d);
  float horizonLight=cut(1.-3.1*abs(y-horizon),d);
  vec3 c=mix(night,body,.68*horizonLight+.53*halo);
  c=mix(c,lit,.26*halo+.24*horizonLight);
  float drift=sin(phase);
  float t=x*8.+route*.87;
  float ridge=.031*sin(t)+.016*cos(t*2.3)+.028*sin(t*4.3);
  float low=.36+.22*abs(x)+ridge*.62;
  float high=.41+.28*abs(x)+ridge;
  if(y<high)c=mix(c,deep,.41);
  if(y<low)c=mix(night,body,.38+.27*horizonLight);
  // A different celestial seal hangs in the centre of each view.
  float breathe=1.+.05*drift*decorations;
  float seal=0.;
  if(sun){
    float spokes=abs(sin(atan(q.y,q.x+.00001)*6.));
    seal=band(r,.104)+.82*band(r-.143,.011);
    if(r>.156 && r<.237 && spokes<.19)seal=.75;
  }else if(rose){
    float petal=cos(atan(q.y,q.x+.00001)*5.-1.57);
    seal=band(r-.126-.05*petal,.012)+band(r,.049);
    if(r<.12+.045*petal)seal+=.36;
  }else{
    seal=band(r,.147)*(1.-band(length(q-vec2(.058,.037)),.131));
    seal+=step(abs(q.x)*1.8+abs(q.y),.062);
  }
  c=mix(c,shine,min(1.,seal*.92*breathe));
  if(r<.33)c+=lit*(.55*band(r-.253,.008)+.18*halo);
  if(y<horizon){
    float v=1.-y/horizon;
    float river=x-(.022+.136*v)*sin(11.*y+route+1.1);
    float bank=.049+.31*v;
    float water=abs(river)/bank;
    float ripple=sin(161.*y+sin(36.*x)+phase*2.);
    if(water<1.){
      c=mix(body,lit,cut(1.-.56*water-.45*v+.13*ripple,d));
      if(abs(river)<.026+.045*v && ripple>.18)c=shine;
      if(water>.84)c=deep;
    }else if(route==1.){
      // The original spring meadow survives on the far bank in River.
      c=mix(vec3(.13,.31,.24),vec3(.77,.91,.43),cut(1.-v-.49*abs(x)+.17*sin(y*63.+x*8.),d));
      vec2 cell=floor(p*vec2(35.,74.));
      if(hash(cell)>.918 && v<.88)c=mix(lit,shine,.8);
    }else{
      c=mix(night,deep,cut(1.-v*.85+.14*ripple,d));
      if(water<1.14)c=lit;
    }
  }
  // Two opposed streams fold back into the stone. Cost is confined to the
  // visible opening, with no extra transparency, lights or particle objects.
  float arch=abs(x)+max(0.,y-.82)*.64;
  float curve=.373+.047*sin(phase+9.*y)+.028*cos(14.*y-phase+x*4.);
  float wave=abs(x)-curve;
  if(arch>.28){
    c=mix(c,night,cut(1.-6.*(.5-arch),d)*.69);
    c+=body*.39*band(wave,.042);
    c+=lit*(.74+.21*drift)*band(wave,.011);
    if(detail>.5)c+=lit*.4*band(wave+.042+.03*sin(phase+x*7.+y*8.),.008);
    if(arch>.476)c=mix(deep,lit,.6+.19*drift);
  }
  if(decorations>.5 && detail>.5){
    vec2 speck=p*vec2(6.,detail>1.5?9.:6.);
    speck.y-=phase/tau*(detail>1.5?9.:6.);
    vec2 cell=floor(speck);
    cell.y=mod(cell.y,detail>1.5?9.:6.);
    float seed=hash(cell);
    vec2 uv=(fract(speck)-.5)+vec2(.25*sin(phase+seed*37.),seed*.34-.17);
    float diamond=abs(uv.x)+abs(uv.y)*.79;
    if(seed>.676 && diamond<.113+.072*approach)c=mix(c,shine,.84);
  }
  float ring=band(r-.62*(1.-energy),.017)*smoothstep(0.,.24,energy);
  c+=lit*(.10*approach+energy*(.17+.18*halo)+.34*ring);
  return c;
}
void main(){
  vec2 p=vec2(local.x-.102*(local.y-.022),local.y-.022);
  float phase=mod(time,6.)*tau/6.;
  float approach=nearGate*decorations;
  float d=pattern();
  vec3 c=rgb;
  if(kind>1.5 && kind<2.5){
    vec3 dark=vec3(.048,.088,.122)+tones[0]*.15;
    if(brightness>0.){
      vec2 uv=vec2(p.x/1.35,p.y/2.65);
      c=mix(dark,opening(uv,phase,d,approach),.34+.66*brightness);
    }else c=dark;
  }else{
    float inner=1.-smoothstep(.67,.84,abs(p.x));
    if(kind<.5){
      vec2 uv=p+local.z*vec2(.37,-.21);
      float strata=hash(floor(uv*vec2(9.,16.)));
      float fleck=hash(floor(uv*28.));
      float tone=.57*strata+.36*fleck+.07*d;
      c*=tone<.29?.78:tone>.70?1.18:1.;
      if(p.y<.20)c*=.75;
      if(p.y<2.66)c+=tones[3]*inner*(.15+.16*approach)*brightness;
    }else if(kind>4.5){
      vec3 jewel=mix(tones[1],tones[3],rgb.r);
      if(rgb.r>.83)jewel=tones[4];
      c=mix(vec3(.065,.112,.14)+.17*rgb.r,jewel,brightness);
      c*=1.+decorations*.052*sin(phase)+approach*.19+energy*.25;
    }else if(kind>3.5){
      float pulse=.5+.5*cos(p.y*4.-phase+sign(p.x)*1.9);
      c=mix(vec3(.026,.077,.091),tones[3],brightness*(.38+approach*.41+decorations*.26*step(.79,pulse)));
      c+=tones[4]*energy*.41;
    }else if(kind>2.5){
      c+=tones[3]*(.056+.10*approach)*brightness;
    }
    c*=mix(.58,1.,min(1.,brightness*1.14));
  }
  gl_FragColor=vec4(c,1.);
}`
