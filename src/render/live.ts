import * as T from 'three'
import { bayer, random } from './art'
import { budget, type Detail } from './quality'
import { type Point, Shape, tau } from './obstacles/carving'

// These fields are owned by one scene. Clocks only advance on simulation ticks.
const color=(c:number)=>new T.Color(c).convertLinearToSRGB()
export class Live {
  readonly clock={value:0}
  readonly enabled={value:1}
  readonly star={value:new T.Vector3()}
  readonly wind={value:0}
  readonly rise={value:0}
  readonly effects:ReturnType<typeof budget>
  readonly root=new T.Group()
  constructor(readonly detail:Detail,readonly ultra=false){
    this.effects=budget(detail,false,ultra)
    this.root.name='living-light'
  }
  tick(time:number,reduced:boolean,star:{x:number,y:number,z:number},gust=0,rise=0){
    this.clock.value=reduced?0:time
    this.enabled.value=Number(!reduced)
    this.star.value.copy(star)
    this.wind.value=gust
    this.rise.value=rise
  }

  // A seeded box or local spray. One draw for the entire emitter.
  dust(seed:number,origin:Point,volume:Point,tint:number,kind:'drift'|'ember'|'gust'|'snow'|'spray'|'spore'|'silk',fraction=1){
    const rng=random(seed)
    const n=Math.floor(this.effects.particles*Math.min(1,Math.max(0,fraction)))
    const seeds=Float32Array.from({length:n*3},()=>rng())
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(seeds,3))
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,volume[1]*.5,0),Math.hypot(...volume)*.6+2)
    const mat=new T.ShaderMaterial({
      uniforms:{clock:this.clock,enabled:this.enabled,wind:this.wind,tint:{value:color(tint)},
        volume:{value:new T.Vector3(...volume)},zoom:{value:1}},
      defines:{[kind.toUpperCase()]:1},
      transparent:true,depthWrite:false,
      vertexShader:`
        uniform float clock,wind,zoom,enabled;
        uniform vec3 volume;
        varying float power;
        void main(){
          vec3 s=position;
          float t=clock*(.4+s.z*.6), k=6.283*s.x+t;
          float a=fract(s.y+t*.14);
          vec3 p=vec3(s.x-.5,a,s.z-.5)*volume;
          p.x+=.33*sin(k+4.*s.y);
          #if defined(SNOW)
            p.y=volume.y-p.y;
          #elif defined(GUST)
            p.x+=wind*(.35+a);
            p.y=s.y*volume.y+.15*sin(k);
          #elif defined(SPRAY)
            a=fract(t*1.4+s.y);
            p=vec3((s.x-.5)*a,4.*a*(1.-a)*s.z,(s.z-.5)*a)*volume;
          #elif defined(EMBER)
            p.y=fract(s.y+t*.26)*volume.y;
          #elif defined(SILK)
            p.y+=.4*sin(p.x+t);
          #elif defined(SPORE)
            p.z+=sin(k)*.35;
          #endif
          power=enabled*min(1.,5.*min(a,1.-a))*(.66+.32*cos(k*2.));
          vec4 view=modelViewMatrix*vec4(p,1.);
          gl_Position=projectionMatrix*view;
          gl_PointSize=clamp(zoom*(1.+s.z*s.z*3.5)*21./max(1.,-view.z),1.,10.);
        }`,
      fragmentShader:`
        varying float power;
        uniform vec3 tint;
        void main(){
          vec2 d=abs(gl_PointCoord-.5);
          if(power<.07 || d.x+d.y>.69)discard;
          #ifdef SILK
          if(abs(gl_PointCoord.x-gl_PointCoord.y)>.23)discard;
          #endif
          gl_FragColor=vec4(tint,power);
        }`
    })
    const points=new T.Points(geo,mat)
    const size=new T.Vector2()
    points.onBeforeRender=r=>{
      r.getDrawingBufferSize(size)
      mat.uniforms.zoom.value=Math.min(size.x,size.y)/360
    }
    points.position.set(...origin)
    this.root.add(points)
    return points
  }

  // Geometry is sampled by arc length once. Width can turn from a curtain
  // toward the horizontal tangent plane on the last stretch into a basin.
  stream(path:Point[],width:number,kind:'water'|'lava'|'silk'|'aurora',tint:number,spill=false){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const length=curve.getLength(),n=Math.min(150,Math.max(16,Math.ceil(length*(3+this.detail))))
    const xyz:number[]=[],uv:number[]=[],idx:number[]=[]
    let normal=new T.Vector3(1,0,0)
    for(let i=0;i<=n;i++){
      const a=i/n,p=curve.getPointAt(a),v=curve.getTangentAt(a)
      const b=new T.Vector3(-v.y,v.x,0)
      if(b.lengthSq()>.001){
        b.normalize()
        if(b.dot(normal)<0)b.negate()
        normal=b
      }
      if(spill)normal.lerp(new T.Vector3(0,0,1),T.MathUtils.smoothstep(a,.76,1)).normalize()
      for(const side of [-1,1]){
        xyz.push(...p.clone().addScaledVector(normal,width*side*.5).toArray())
        uv.push(side,a*length)
      }
      const j=i*2
      if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(idx)
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({
      side:T.DoubleSide,defines:{[kind.toUpperCase()]:1,DETAIL:this.detail},
      uniforms:{clock:this.clock,rise:this.rise,enabled:this.enabled,tint:{value:color(tint)},star:this.star},
      vertexShader:`
        uniform float clock;
        varying vec2 f;
        varying vec3 world;
        void main(){
          f=uv;
          vec3 p=position;
          #ifdef SILK
            p.y+=.05*sin(clock*1.7+uv.y*1.3);
          #endif
          world=(modelMatrix*vec4(p,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:bayer+`
        uniform float clock,rise,enabled;
        uniform vec3 tint,star;
        varying vec2 f;
        varying vec3 world;
        void main(){
          float v=f.y-clock*1.8;
          float u=f.x+.06*sin(v*2.6);
          float core=1.-abs(u);
          if(core<.02)discard;
          float seam=sin(13.*u+1.4*sin(v*2.1+u*4.));
          float band=sin(v*5.4+u*7.+seam)*.28+seam*.24;
          #if DETAIL > 0
            band+=enabled*.23*sin(24.*u-7.*v+3.*seam);
          #endif
          float strength=core*.48+band+.25+rise*.18;
          vec3 c=tint;
          #if defined(LAVA)
            c=strength<.08?vec3(.19,.055,.103):strength<.38?vec3(.53,.135,.105):
              strength<.7?vec3(.86,.27,.085):strength<.99?tint:vec3(1.,.87,.47);
          #elif defined(SILK)
            c=mix(tint*.55,vec3(1.,.89,.92),step(.78,strength));
          #else
            if(core<.11 && pattern()>.48)discard;
            c=tint*(strength<.18?.37:strength<.49?.65:strength<.79?.89:1.);
            if(strength>.94||abs(u-.71)<.07)c=mix(c,vec3(.89,1.,1.),.78);
            #ifdef AURORA
              if(abs(seam)<.45)discard;
            #endif
          #endif
          if(distance(world,star)<2.3)c+=vec3(.13,.09,.035);
          gl_FragColor=vec4(c,1.);
        }`
    }))
    this.root.add(mesh)
    return mesh
  }

  // Folded leaves bend around the base. A nearby light opens the spray.
  foliage(points:Point[],seed:number,palette:number[],size=1){
    const rand=random(seed),s=new Shape(),anchors:number[]=[]
    for(const [x,y,z] of points){
      const start=s.vertices.length
      for(let j=0;j<4+this.detail*2;j++){
        const a=j*2.4+rand()*.31,h=(.3+.52*rand())*size,w=h*(.56+.57*rand())
        s.blade([x,y,z],[x+w*Math.sin(a),y+h,z+w*Math.cos(a)],.13*h,.12*h,palette[j%3],palette[(j+1)%3])
      }
      for(let k=start;k<s.vertices.length;k+=3)anchors.push(x,y,z)
    }
    const g=s.geometry()
    g.setAttribute('anchor',new T.Float32BufferAttribute(anchors,3))
    const mat=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,uniforms:{clock:this.clock,wind:this.wind,star:this.star,enabled:this.enabled},
      vertexShader:`
        attribute vec3 anchor;
        uniform vec3 star;
        uniform float clock,wind,enabled;
        varying vec3 rgb;
        void main(){
          float open=1.-smoothstep(.5,3.8,distance(anchor,star));
          vec3 d=position-anchor;
          d.xz*=.78+.46*open;
          d.x+=d.y*(.115*sin(clock*1.64+anchor.x*3.)+.16*wind)*enabled;
          d.y*=1.-.21*open;
          rgb=color*(.73+.77*open)+vec3(.065,.037,.005)*open;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(anchor+d,1.);
        }`,
      fragmentShader:`varying vec3 rgb;
        void main(){
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }`
    })
    this.root.add(new T.Mesh(g,mat))
  }
}

export function cap(s:Shape,x:number,y:number,z:number,h:number,w:number,c:number,spots:number){
  s.shell(x,z,9,[[y,.24*w,0],[y+h*.27,.1*w,0x392c60],[y+h*.86,.14*w,0x776a9d],
    [y+h*.89,w,0x9285de],[y+h*.908,w,spots],[y+h*.97,w,c],[y+h*1.12,w*.72,c],[y+h*1.18,.02*w,0x9064cd]])
  for(let j=0;j<16;j++){
    const a=j*tau/16
    const r=w*(.51+.36*Math.sin(j*15)**2)
    const u=Math.cos(a),v=Math.sin(a)
    s.spar([x+u*w*.1,y+h*.85,z+v*w*.1],[x+u*w*.98,y+h*.89,z+v*w*.98],.018*w,.014*w,spots,spots,3)
    const tip=y+h*(r>w*.72?1.12-(r/w-.72)*.52:1.18-.082*r/w)
    s.shell(x+r*u,z+r*v,5,[[tip-.075*h,.041*w,0],[tip+.008*h,.025*w,0xc497eb],[tip+.012*h,0,spots]])
    if(j%3===1)s.spar([x+u*w*.96,y+h*.9,z+v*w*.96],[x+u*w*.94,y+h*(.77+.06*v),z+v*w*.94],.013*w,.007*w,0x6a5dba,spots,3)
  }
}
