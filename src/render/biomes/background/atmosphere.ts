import * as T from 'three'
import type { Light } from './materials'
import { lightShader } from './materials'

// The ribbon is physically behind the near trees and sits over the distant
// valleys. It never overlays a puzzle surface, even on the highest springs.
export function valleyMist(scene:T.Group,light:Light,end:number) {
  if(!light.detail.value)return
  const geo=new T.PlaneGeometry(end+84,28).translate(end/2,13,-13.74)
  const material=new T.ShaderMaterial({
    uniforms:light,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:lightShader+`
      void main(){
        if(decorations<.5)discard;
        vec2 p=world.xy;
        bool marsh=stage==8;
        bool forest=stage==4;
        bool cave=stage==5 || stage==10;
        float t=time*(.012+.017*wind);
        vec4 n=texture2D(field,vec2(p.x*.041-t,p.y*.097+.38));
        float drift=marsh?.27:stage==9?1.26:.56;
        float y=1.54+drift*(n.r-.53)+.35*sin(.73*p.x+t);
        float layer=1.-smoothstep(.1,marsh?1.84:1.22,abs(p.y-y));
        float veil=layer*(marsh?.39:.19);
        if(detail==2) {
          float upper=1.-smoothstep(0.,.94,abs(p.y-3.-.81*n.r));
          veil+=upper*.13*(1.-n.g);
        }
        float u=p.x+p.y*sign(sun.x)*.54;
        vec4 canopy=texture2D(field,vec2(u*.073+t*.17,.66));
        float shafts=smoothstep(.52,.96,canopy.r+.24*canopy.b);
        float sunbeam=(1.-smoothstep(4.,13.,p.y))*shafts;
        vec3 tint=mix(fogTint,sky[3],forest?.42:.13);
        if(stage==11)tint=mix(tint,vec3(1.,.78,.53),dawn);
        if(cave)tint=stage==5?vec3(.34,.83,.85):vec3(.53,.38,.9);
        float power=veil+sunbeam*(cave?.09:forest?.25:.085);
        if(stage==9)power*=1.-.56*progress;
        float opacity=band(power,24.);
        if(opacity<.01)discard;
        gl_FragColor=vec4(tint,opacity);
      }`
  })
  const fog=new T.Mesh(geo,material)
  fog.name='Valley mist'
  fog.renderOrder=-3
  scene.add(fog)
}
