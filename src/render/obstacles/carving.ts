import * as T from 'three'

export const tau=Math.PI*2
export type Point=[number,number,number]
export const polar=(x:number,y:number,z:number,a:number,r:number):Point=>[x+Math.cos(a)*r,y,z+Math.sin(a)*r]
export const gold=0xffda75, sun=0xfff7c7, dark=0x233150, cyan=0x68f8e4

// Batch flat facets by moving part, with each part's origin at its pivot.
export class Shape {
  private tint=new T.Color()
  vertices:number[]=[]
  colors:number[]=[]
  face(color:number,...p:Point[]){
    const tint=this.tint.setHex(color)
    for(let i=1;i<p.length-1;i++){
      for(const v of [p[0],p[i],p[i+1]]){
        this.vertices.push(...v)
        this.colors.push(tint.r,tint.g,tint.b)
      }
    }
  }

  shell(x:number,z:number,sides:number,profile:[number,number,number][],lean=0){
    for(let j=1;j<profile.length;j++){
      const [y,r]=profile[j-1], [h,w,color]=profile[j]
      for(let i=0;i<sides;i++){
        const a=i*tau/sides,b=(i+1)*tau/sides
        const light=Math.cos((a+b)/2+2.53)
        const c=this.tint.setHex(color).multiplyScalar(light>.49?1.27:light<-.4?.61:.9).getHex()
        this.face(c,polar(x+lean*y,y,z,a,r),polar(x+lean*y,y,z,b,r),
          polar(x+lean*h,h,z,b,w),polar(x+lean*h,h,z,a,w))
      }
    }
  }

  ring(x:number,y:number,z:number,r:number,width:number,color:number,sides=24){
    for(let i=0;i<sides;i++){
      const a=tau*i/sides,b=tau*(i+1)/sides
      this.face(color,polar(x,y,z,a,r),polar(x,y,z,b,r),polar(x,y,z,b,r-width),polar(x,y,z,a,r-width))
    }
  }

  crystal(x:number,z:number,h:number,w:number,tint:number,lean=0){
    this.shell(x,z,6,[[0,w*.42,0],[.22*h,w,dark],[.72*h,w*.85,tint],[h,0,0xeeffff]],lean)
  }

  star(x:number,y:number,z:number,r:number,color:number){
    for(let i=0;i<4;i++){
      const a=i*tau/4
      this.face(color,[x,y,z],polar(x,y,z,a-.77,r*.41),polar(x,y,z,a,r),polar(x,y,z,a+.77,r*.41))
    }
  }

  // A broken band inset into a horizontal surface.
  arc(x:number,y:number,z:number,r:number,w:number,a:number,b:number,color:number,n=5){
    const p=(i:number,d:number)=>polar(x,y,z,a+(b-a)*i/n,d)
    for(let i=0;i<n;i++)this.face(color,p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w))
  }

  // Fold two planes about the midrib. Works for leaves, feathers and scales.
  blade(a:Point,b:Point,w:number,lift:number,left:number,right:number){
    const dx=b[0]-a[0], dz=b[2]-a[2]
    const k=w/Math.max(.001,Math.hypot(dx,dz))
    const x=a[0]+dx*.55,y=a[1]+(b[1]-a[1])*.55,z=a[2]+dz*.55
    const mid:Point=[x,y+lift,z]
    const l:Point=[x+dz*k,y,z-dx*k], r:Point=[x-dz*k,y,z+dx*k]
    this.face(left,a,l,mid)
    this.face(left,l,b,mid)
    this.face(right,a,mid,r)
    this.face(right,mid,b,r)
  }

  // Tapered hexagonal spars share a stable cross-section along each segment.
  spar(a:Point,b:Point,r:number,t:number,shade:number,light:number,sides=5){
    const axis=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const across=new T.Vector3(0,1,0)
    if(Math.abs(axis.y)>.93)across.set(1,0,0)
    across.cross(axis).normalize()
    const up=axis.clone().cross(across)
    const section=(p:Point,w:number)=>Array.from({length:sides},(_,i):Point=>{
      const angle=tau*i/sides, u=Math.cos(angle)*w,v=Math.sin(angle)*w
      return [p[0]+u*across.x+v*up.x,p[1]+u*across.y+v*up.y,p[2]+u*across.z+v*up.z]
    })
    const start=section(a,r),end=section(b,t)
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      this.face(i===1||i===2?light:shade,start[i],end[i],end[j],start[j])
    }
    this.face(shade,...start)
    this.face(light,...end)
  }

  geometry(){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    return geometry
  }

  mesh(brightness=1){
    const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:new T.Color().setScalar(brightness)})
    // Chisel marks live on the model. No screen-space noise or moving UV grid.
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 cut;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ncut=position;')
      shader.fragmentShader='varying vec3 cut;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 cell=floor((cut.xz+cut.y*vec2(.71,1.7))*vec2(12.,17.));
        vec3 u=fract(cell.xyx*vec3(.1313,.1771,.1099));
        u+=dot(u,u.zxy+31.45);
        float flake=fract((u.x+u.y)*u.z);
        diffuseColor.rgb*=flake<.11?.77:flake>.92?1.25:1.;
      `)
    }
    return new T.Mesh(this.geometry(),material)
  }
}
