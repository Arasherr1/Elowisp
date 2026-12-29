import * as T from 'three'
import { lightShader, type Light } from './background/materials'
import { reach } from './background/terrain'

// Set the sky beyond every divide but inside the 80-unit far plane even
// during the final canopy lift. Only the distant sun follows the viewer.
export function sky(scene:T.Group,end:number,uniforms:Light) {
  const geo=new T.PlaneGeometry(end+2*reach+20,65).translate(end/2,18,-42)
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 world;
      void main(){
        world=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:lightShader+`
      void main(){
        vec2 p=world.xy;
        vec4 seed=texture2D(field,p*.035);
        float y=p.y+(seed.r-.5)*.75;
        if(stage==5 || stage==10){
          // Cold reflected light at the back of an enclosed cave.
          float arch=cos(.38*p.x+seed.r)*.5+.5;
          float pool=1.-smoothstep(1.,11.,abs(y-4.)+3.*arch);
          vec3 light=stage==5?vec3(.29,.64,.74):vec3(.25,.17,.54);
          vec3 c=mix(sky[0],light,band(pool*(.63+.28*seed.r),10.));
          gl_FragColor=vec4(c,1.);
          return;
        }
        float height=band(smoothstep(3.2,15.6,y),19.);
        vec3 c=height<.5?mix(sky[2],sky[1],height*2.):mix(sky[1],sky[0],height*2.-1.);
        if(stage==11){
          vec3 day=mix(vec3(1.,.72,.48),vec3(.34,.66,.95),height);
          c=mix(c,day,dawn);
        }
        if(stage==4 || stage==11 || stage==7 || stage>=14){
          float star=texture2D(field,floor(p*6.)/256.).a;
          if(stage>=14){
            // A veil of starlight above the horizon, fading at first light.
            float veil=smoothstep(2.6,8.,y);
            float lane=abs(p.y-9.7+2.13*sin(p.x*.105)+seed.r*1.73);
            // The curved dust lane threads the sky even when the upper
            // clouds fall outside landscape framing.
            vec4 dust=texture2D(field,vec2(p.x*.074,lane*.17));
            float nebula=(1.-smoothstep(.14,2.32,lane))*dust.r;
            vec3 tint=stage==14?vec3(.32,.38,.84):vec3(.53,.32,.61);
            c=mix(c,tint,band(nebula,9.)*.48);
            if(nebula>.22&&dust.a>.947)c=mix(c,sky[3],.43);
            c=mix(c,sky[0],veil*(stage==15?.63:.19));
            if(lane<2.8)c=mix(c,sky[3],band((1.-lane/2.8)*seed.b,8.)*.19);
            if(star>.989)c=mix(c,sky[3],veil*(star>.996?.91:.54));
          }else if(star>.997 && y>6.)c=mix(c,sky[3],(1.-dawn)*.8);
        }
        vec2 offset=p-sun-vec2(cameraPosition.x,stage==11?(dawn-1.)*6.:0.);
        float r=length(offset);
        if(stage==15){
          offset.y+=4.8*(1.-dawn);
          r=length(offset);
          vec3 newDay=mix(vec3(1.,.78,.61),vec3(.52,.54,.78),height);
          vec3 firstRay=mix(vec3(.97,.54,.46),vec3(.5,.35,.67),height);
          c=mix(c,firstRay,.26*progress*(1.-dawn));
          c=mix(c,newDay,dawn);
          // A stepped fan of light emerges from the first visible sliver.
          float rays=cos(17.*atan(offset.x,max(.01,offset.y))+.74*seed.r);
          float rayMask=step(.74,rays)*(1.-smoothstep(2.,12.,r));
          c=mix(c,vec3(1.,.87,.65),dawn*rayMask*.23);
        }
        float disk=stage==14?3.55:stage==4?1.36:stage==7?2.42:1.72;
        float strength=stage==12?.19:stage==15?dawn:stage==8?.29:stage==11?dawn:1.;
        vec3 sunColor=stage==15?vec3(1.,.9,.67):stage==11?vec3(1.,.96,.78):sky[3];
        float glow=band(1.-smoothstep(disk,9.3,r),12.);
        c=mix(c,sunColor,strength*(r<disk?.97:glow*.39));
        if(stage==14 && r<disk){
          vec2 q=floor(offset*13.)/13.;
          vec4 dust=texture2D(field,q*.135);
          float mare=length(q-vec2(-.39,.22))+.39*dust.g;
          float lunar=length(offset-vec2(.57,.86))+.47*(dust.r-.5);
          c=mix(vec3(.55,.61,.82),sky[3],lunar>3.55?.28:dust.r>.64?.69:.98);
          if(dust.r>.54 && mare<3.1)c*=vec3(.84,.84,.93);
          // Paired flooded basins and the bright sunward crater rim.
          float pits=min(length(q-vec2(-1.17,1.24))-.59,
            min(length(q-vec2(-1.81,.46))-.34,length(q-vec2(.73,-1.89))-.46));
          if(pits<0.)c*=vec3(.81,.87,.96);
          if(pits>=0. && pits<.12)c=vec3(.97,.98,1.);
          if(r>disk-.12)c=vec3(.94,.95,1.);
        }
        // Long anvils and smaller sunlit cumulus. The base is flatter than
        // the billowing top. Empty gaps keep the gradients readable.
        vec2 uv=vec2(p.x*(stage==2?.019:.029),p.y*.057);
        uv.x-=time*wind*.013;
        vec4 vapour=texture2D(field,uv);
        if(stage==6 && y>8.){
          float aurora=1.-smoothstep(.0,1.58,abs(y-11.7-2.6*vapour.r));
          c=mix(c,vec3(.54,.95,.86),band(aurora*.28,22.)*(1.-progress));
        }
        float feather=texture2D(field,uv*2.16).r;
        // A smaller, distant cloud shelf remains visible through gaps
        // between the billowing tops of the nearer bank.
        float veil=p.y-6.65-.77*seed.r;
        if(veil>0. && veil<.21+.83*feather && seed.b>.23 && stage!=4 && stage<14)
          c=mix(c,sky[3],stage==11?.09:.37);
        float deck=p.y-7.43-1.58*vapour.r;
        deck+=feather*.31;
        if(stage>=14){
          float belt=p.y-5.86+.53*seed.r-.85*feather;
          if(belt>-.11 && belt<.16+vapour.b*.41 && vapour.r>.43){
            vec3 vapourLight=mix(vec3(.7,.71,.96),vec3(1.,.8,.54),dawn);
            c=mix(c,vapourLight,belt<.12?.21:.42);
          }
        }
        if(stage==2)deck*=1.41;
        float edge=abs(deck-.55)-.64-vapour.r*1.53+.31*vapour.g;
        edge+=.39*abs(vapour.b-.51);
        float cloud=vapour.r+.13*vapour.b-.49-max(0.,edge)-.14*feather;
        if(cloud>0. && deck>-.4){
          vec3 base=mix(sky[1],sky[3],.46);
          vec3 lit=mix(base,sky[3],deck>.12+vapour.g?.86:.21);
          if(deck<-.16)lit=mix(base,c,.45);
          if(cloud<.038 && deck>.58)lit=sky[3];
          if(stage==11)lit=mix(vec3(.53,.41,.69),vec3(1.,.83,.72),dawn);
          c=mix(c,lit,stage>=14?.12:stage==4?.18:stage==11?.14:.89);
        }
        if(stage<14 && stage!=4 && stage!=11 && vapour.b>.27 && feather>.26)
          if(abs(y-11.79-vapour.r)<.14 || abs(y-11.43-vapour.r)<.056)
            c=mix(c,sky[3],.29);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const dome=new T.Mesh(geo,material)
  dome.name='Distant air'
  dome.renderOrder=5
  scene.add(dome)
}
