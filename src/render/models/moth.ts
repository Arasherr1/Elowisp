import * as T from 'three'
import { batch, oval } from '../art'

type Point = [number,number]
const ink=0x30254d, plum=0x51386f, violet=0x8b75bd, lilac=0xbca6e5
const jade=0x399592, mint=0x80e6c3, peach=0xfa8584, gold=0xffc762, ivory=0xfff8dc

function wing() {
  const points:number[]=[], colors:number[]=[]
  function face(tint:number,z:number,...p:Point[]) {
    const color=new T.Color(tint)
    for(let i=1;i<p.length-1;i++){
      for(const [x,y] of [p[0],p[i],p[i+1]]){
        points.push(x,y,z)
        colors.push(color.r,color.g,color.b)
      }
    }
  }
  function jewel(x:number,y:number,r:number,h:number,tint:number,z:number){
    face(tint,z,[x-r,y],[x,y+h],[x+r,y],[x,y-h])
  }
  // Concentric scallops and veins emanate from each of the two eyespots.
  function lobe(x:number,y:number,outline:Point[],palette:number[],z:number,radius:number){
    const rings=[1,.946,.81,.75,.48,0]
    const at=([u,v]:Point,r:number):Point=>[x+(u-x)*r,y+(v-y)*r]
    outline.forEach((p,i)=>{
      const q=outline[(i+1)%outline.length]
      palette.forEach((tint,j)=>{
        const r=rings[j],s=rings[j+1]
        const a=at(p,r),b=at(q,r),c=at(q,s),d=at(p,s)
        face(tint,z,a,b,c,d)
        if(j===1 && i%2) jewel((a[0]+c[0])/2,(a[1]+c[1])/2,.048,.043,gold,z+.005)
        if(j>=3 && i%3===1)face(palette[2],z+.004,a,at(b,.96),d)
      })
    })
    // Sparse branches fan out from the eye, fading into the scalloped border.
    for(let i=1;i<outline.length;i+=3){
      const a=at(outline[i],.51),b=at(outline[(i+1)%outline.length],.92)
      face(palette[2],z+.006,a,b,[b[0]+.02,b[1]-.03])
      jewel(b[0],b[1],.038,.049,gold,z+.008)
    }
    const iris=[ink,ivory,gold,plum,ink]
    iris.forEach((tint,i)=>{
      const r=radius*(1-i*.155)
      face(tint,z+.008+i*.004,...Array.from({length:14},(_,j):Point=>{
        const a=Math.PI*2*j/14
        return [x+r*Math.cos(a),y+r*.86*Math.sin(a)]
      }))
    })
    jewel(x+.035,y+.03,radius*.21,radius*.31,ivory,z+.03)
  }
  // A long swept train trails the rounded hindwing.
  face(plum,-.01,[.94,-.51],[1.36,-.47],[1.71,-1.10],[1.68,-1.19],[1.51,-1.16])
  face(peach,-.003,[1.11,-.58],[1.31,-.53],[1.65,-1.11],[1.55,-1.06])
  jewel(1.6,-1.04,.045,.092,gold,.001)
  lobe(.98,-.52,[
    [.10,.09],[.85,.19],[1.46,.13],[1.71,-.23],[1.65,-.46],[1.46,-.54],
    [1.42,-.68],[1.25,-.77],[1.13,-.76],[1.01,-.92],[.77,-.92],[.69,-.84],
    [.56,-.88],[.36,-.73],[.17,-.38]
  ],[ink,violet,peach,lilac,violet],0,.176)
  lobe(1.53,.46,[
    [.09,.02],[.53,.45],[.97,.75],[1.46,.98],[1.95,1.09],[2.25,1.05],
    [2.31,.91],[2.23,.54],[2.05,.26],[2.04,.13],[1.85,-.04],[1.64,-.08],
    [1.54,-.18],[1.34,-.22],[1.19,-.16],[.95,-.25],[.59,-.18],[.24,-.15]
  ],[ink,plum,jade,mint,0xbdfbd0],.053,.268)
  jewel(.79,.18,.15,.079,ivory,.085)
  jewel(1.09,.05,.062,.071,gold,.085)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}

export function moth(brightness=1) {
  const root=new T.Group(), torso=new T.Group()
  root.add(torso)
  torso.rotation.x=-.42
  const right=wing(),left=right.clone()
  left.userData.surface=right.userData.surface='petal'
  left.scale.x=-1
  left.scale.y=right.scale.y=.78
  const fluff=[
    oval(0,-.31,.09,.227,.52,.22,plum),
    oval(0,-.47,.17,.212,.24,.19,violet),
    oval(0,-.35,.18,.23,.16,.20,gold),
    oval(0,-.14,.20,.28,.23,.225,0xf1ac90),
    oval(0,.016,.21,.38,.20,.226,ivory),
    oval(0,.20,.25,.347,.284,.276,ivory),
    oval(0,.39,.27,.11,.154,.15,0xffdf92)
  ]
  const whiskers:T.Mesh[]=[]
  for(const side of [-1,1]){
    fluff.push(
      oval(side*.153,.204,.499,.078,.105,.044,ink),
      oval(side*.168,.246,.541,.025,.031,.019,ivory),
      oval(side*.23,.116,.465,.065,.032,.031,peach),
      oval(side*.198,-.176,.398,.071,.099,.066,ivory)
    )
    for(let j=0;j<7;j++){
      const t=j/6, x=side*(.126+t*.459), y=.39+t*.71-.27*t*t
      const plume=oval(x,y,.246,.039+.063*Math.sin(Math.PI*t),.104,.036,j===6?gold:plum)
      plume.geometry=new T.SphereGeometry(1,6,4)
      plume.rotation.z=side*(.23-t*.44)
      whiskers.push(plume)
    }
  }
  const body=batch(fluff), antennae=batch(whiskers)
  for(const mesh of [body,antennae,right])mesh.material.color.setScalar(brightness)
  body.userData.surface='silk'
  body.userData.beacon=true
  torso.add(body,antennae)
  root.add(left,right)
  left.rotation.order=right.rotation.order="YXZ"
  left.rotation.x=right.rotation.x=-.44
  function update(time:number,resting:boolean) {
    const beat=Math.sin(time*(resting?3:9))
    right.rotation.y=resting?-.38+beat*.12:.1+beat*.74
    left.rotation.y=-right.rotation.y
    torso.rotation.z=.035*Math.sin(time*3.2)
    antennae.scale.y=(resting?.74:1)+beat*.052
    torso.rotation.x=resting?-.21:-.42+beat*.053
    body.scale.y=1-beat*.025
  }
  return {root,update}
}
