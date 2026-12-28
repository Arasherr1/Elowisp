import * as T from 'three'
import { random,bayer } from '../art'
import { blend } from '../biomes/palette'
import type { Grove,Point } from '../biomes/mesh'
import type { Live } from '../live'

// The darkest recesses fall behind the web, whale, springs and hearths.
// Sections share a keystone line, giving the return face a different width
// from the lit plane. Sections are in world coordinates, never camera UVs.
type Section=[number,number,number] // x, level, half width
function buttress(g:Grove,z:number,sections:Section[],shade:number,light:number,rim:number){
  const edge=([x,y,w]:Section):Point[]=>[
    [x-w,y,z],[x-w*.52,y+w*.15,z+w*.31],[x+w*.29,y+w*.08,z+w*.37],[x+w,y,z]]
  const tones=[light,blend(shade,light,.34),shade]
  let row=edge(sections[0])
  for(let j=1;j<sections.length;j++){
    const next=edge(sections[j])
    for(let k=0;k<3;k++)g.surface('stone',tones[k],row[k],row[k+1],next[k+1],next[k])
    if(j%3===1){
      const [a,b]=row,[c,d]=next
      const tip:Point=[c[0]*.8+d[0]*.2,d[1],d[2]+.025]
      g.face(rim,[a[0],a[1],a[2]+.025],[b[0],b[1],b[2]+.025],tip)
    }
    row=next
  }
  g.face(light,...row)
}

export function relief(v:Live,g:Grove,kind:number,[dark,mid,accent]:readonly number[]){
  const sea=kind===2,silk=kind===1,fire=kind===3
  const rng=random(5620+kind),hue=(t:number)=>blend(dark,mid,t)
  const shade=blend(dark,0x01040c,.35),rim=blend(mid,accent,sea?.08:.19)
  // Open water has no ceiling. Suspended fronds taper toward the caustics.
  if(sea){
    for(const [x,h,z] of [[-9,17,-17],[-4,7,-12],[6,12,-16],[10,4,-11],[16,9,-18],
      [21,16,-14],[29,6,-17],[33,15,-13],[41,9,-17],[48,6,-12],[55,14,-16],[64,8,-21]]){
      for(let j=0;j<3;j++){
        const height=h*(1-j*.24),w=.09-j*.022
        const tip=(t:number):Point=>[x+j*.48+Math.sin(6*t+j)*.59+t*(j-1),height*t-1,z+j*.31]
        for(let i=0;i<18;i++){
          const a=tip(i/18),b=tip((i+1)/18),side=i%2?-1:1,u=w*(1-i/22)
          g.face(hue(.46),a,b,[b[0]+u,b[1],b[2]],[a[0]+u,a[1],a[2]])
          const leaf:Point=[a[0]+side*(.22+rng()*.57),a[1]+.29+rng()*.7,a[2]+.18]
          const fold:Point=[a[0]+side*.24,a[1]+.53,a[2]+.36]
          g.face(hue(.39),a,fold,leaf)
          g.face(i%5===0?hue(.91):hue(.59),a,leaf,[a[0]+side*.54,a[1]+.34,a[2]+.08])
        }
      }
    }
  }else if(fire){
    // Fracture families, cooled columns and a few hairline vents.
    for(const [x,h,width] of [[-9,16,8],[5.8,8,3],[16,14,5],[20,4,4],[29,9,4],[37,14,5],[48,6,3],[56,16,8]]){
      for(let i=0;i<7;i++){
        const u=x+(i-3)*width*.23,w=width*(.13+rng()*.07),y=h*(.48+rng()*.45)
        const z=-17+rng()*4
        buttress(g,z,[[u,-2,w*1.6],[u+.36,y*.51,w],[u-.2,y-.29,w*.97],[u,y,w*.79]],
          shade,blend(dark,0x604057,.46),hue(.62))
        if(i%4===0){
          const a=u-.52*w,b=z+w*.44
          g.face(0x823132,[a,y-.37,b],[a+.03,y-.37,b],[a+.41,y*.61,b],[a+.35,y*.57,b])
        }
      }
    }
  }else{
    const sites=silk?[-9,-4.8,8.3,18.9,22.2,32.7,42.1,55.8,62]:[-10,-3,7.9,18.1,21.7,32.2,36.4,46,56.8,64]
    for(const [i,x] of sites.entries()){
      const z=-15.6-(i%3)*1.23,h=6+rng()*4,w=1.4+rng()*1.7,d=i%2?1:-1
      const stone:Section[]=[[x,-2,1.8*w],[x+d,2,w],[x-d*.51,h*.63,w*.54],[x,h,w*.66],
        [x+d*.38,h+2,w*1.19],[x+d,16,5.31],[x,24,7]]
      buttress(g,z,stone,shade,hue(.57),hue(.83))
      for(const side of [-1,1]){
        // Natural arch springers / twisted tree forks.
        const p=x+side*2.8
        buttress(g,z+.52,[[x,h*.49,.56],[x+side,h*.7,.84],[p,h*.84,.91],
          [p+side*1.6,h+1,silk?.36:1.33],[p+side*2.7,h+2,silk?.21:2.4]],
          shade,hue(.41),hue(.6))
        for(let n=0;n<5;n++){
          const a=p+side*rng()*1.8,b=h*.94+rng()*.81
          buttress(g,z+.48,[[a,b+1,.24+rng()*.51],[a-.11,b,.18],[a+side*.13,b-rng()*2.7,.012]],
            shade,hue(.35),hue(.59))
        }
      }
    }
  }
  // Submerged or buried talus. Keep the central void dark for the landmarks.
  for(let layer=0;layer<2;layer++){
    for(let x=-25;x<80;){
      const w=1.65+rng()*4.1,z=-26+layer*12+rng()
      const h=(layer?(sea?1.6:2.75):sea?6:12)*(.51+.31*Math.sin(.71*x)+rng()*.51)
      const dx=(fire?.38:1.69)*(rng()-.48)
      buttress(g,z,[[x,-3,w*1.37],[x+dx,h*.48,w],[x-dx,h*.79,w*.71],[x+dx,h,w*.29]],
        layer?shade:hue(.16),layer?hue(.59):hue(.36),layer?hue(.84):hue(.51))
      x+=w*(.9+rng()*.71)
    }
  }
  const backdrop=new T.Mesh(new T.PlaneGeometry(156,76),new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(mid).convertLinearToSRGB()},dark:{value:new T.Color(shade).convertLinearToSRGB()},
      clock:v.clock,rise:v.rise,center:{value:fire?1:sea?12:6}},
    vertexShader:`varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:bayer+`
      uniform vec3 dark,tone;
      uniform float clock,rise,center;
      varying vec2 p;
      void main(){
        float x=p.x+p.y*.32;
        float beam=sin(x*.66+.4*sin(x*.38+clock*.09))+sin(x*1.12-clock*.051)*.4;
        float value=.48+.12*rise+.14*beam+.095*sin(x*.27+p.y*.21);
        float haze=value*(1.-smoothstep(1.,19.,abs(p.y-center)));
        gl_FragColor=vec4(mix(dark,tone,floor(haze*9.+pattern()*.6)/9.),1.);
      }`
  }))
  backdrop.position.set(25,0,-32)
  v.root.add(backdrop)
}
