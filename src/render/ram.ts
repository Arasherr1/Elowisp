import * as T from 'three'
import type { Ram } from '../game/ram'
import { batch, random } from './art'

function piece(geometry:T.BufferGeometry,color:number,x:number,y:number,z:number){
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color}))
  mesh.position.set(x,y,z)
  return mesh
}

function stone(color:number,x:number,y:number,z:number,w:number,h:number,d:number,detail=0){
  const geo=new T.IcosahedronGeometry(1,detail)
  const normals=geo.attributes.normal
  const rgb:number[]=[]
  const tint=new T.Color(color)
  for(let i=0;i<normals.count;i+=3){
    const light=normals.getY(i)*.85 - normals.getX(i)*.4
    const tone=light<-.3?.43:light>.36?1.21:.83
    for(let j=0;j<3;j++)rgb.push(tint.r*tone,tint.g*tone,tint.b*tone)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  return piece(geo.scale(w,h,d),color,x,y,z)
}

type Point=[number,number,number]
// Narrowing sections make each horn curl from the brow to a bright point.
function segment(color:number,p:Point,q:Point,a:number,b=a) {
  const start=new T.Vector3(...p),end=new T.Vector3(...q)
  const center=start.clone().lerp(end,.5)
  const geometry=new T.CylinderGeometry(b,a,start.distanceTo(end)+.014,6,1,true)
  const mesh=piece(geometry,color,center.x,center.y,center.z)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
  return mesh
}

function wall(x:number,z:number,width:number,height:number) {
  const root=new T.Group()
  root.position.set(x,0,z)
  const rand=random(967)
  const chunks:T.Mesh[]=[], rubble:T.Mesh[]=[], glyphs:T.Mesh[]=[]
  const face=width/2
  const rows=Math.ceil(height/.56)
  for(let i=0;i<rows;i++){
    const count=Math.ceil(width/1.2)+i%2
    const h=height/rows,d=width/count
    for(let j=0;j<count;j++){
      const y=(i+.5)*h,u=(j+.5)*d-face
      const color=rand()>.48?0xa9604d:0x915044
      chunks.push(
        piece(new T.BoxGeometry(.91,h-.027,d-.022),color,0,y,u),
        piece(new T.BoxGeometry(.928,.069,d-.02),0xca7d50,0,y+h*.5-.05,u),
        piece(new T.BoxGeometry(.022,h-.023,d-.018),0x573347,.463,y,u),
        piece(new T.BoxGeometry(.91,.018,d-.018),0xffcb88,0,y+h*.5-.01,u))
    }
  }
  // Keystones straddle the fault, leaving the fault itself uninterrupted.
  for(const sign of [-1,1]){
    for(let j=0;j<rows;j++){
      const y=(j+.5)*height/rows
      chunks.push(stone(j%2?0xb36445:0xd58050,sign*.385,y,face,.129,.17,.08))
    }
    chunks.push(stone(0x653346,sign*.38,.117,face,.187,.23,.16))
  }
  chunks.push(piece(new T.BoxGeometry(.86,height-.14,width-.035),0x393b56,0,height/2,0))
  // Carry the fissure across both surfaces visible from the play camera.
  const cracks:Point[]=[[-.37,.02,face],[.09,height*.33,face],[-.22,height*.6,face],
    [.16,height*.82,face],[-.02,height,face],[.28,height,face*.52],
    [-.29,height,-face*.23],[.17,height,-face*.66],[-.05,height,-face]]
  for(let i=1;i<cracks.length;i++)chunks.push(segment(0x2e1f34,cracks[i-1],cracks[i],.063))
  for(let i=1;i<=4;i++){
    const raised=([x,y,z]:Point):Point=>[x,y,z+.07]
    glyphs.push(segment(0xffbc68,raised(cracks[i-1]),raised(cracks[i]),.025))
  }
  chunks.push(segment(0x2e1f34,cracks[3],[.46,height*.69,face],.05,.02))
  for(let i=0;i<15;i++){
    const u=rand()*width-face,r=.08+rand()*.14
    chunks.push(stone(i%2?0x66774f:0x99b94c,.36+rand()*.085,height,u,r,r*.66,r))
    rubble.push(stone(i%3?0x984a42:0xcb7a53,(rand()-.5)*1.08,.025,u,r*1.38,r,r*1.2))
  }
  // Matching concentric marks on the masonry and the place to aim.
  for(const ground of [true,false]){
    for(const [i,color] of [0x634243,0xffac26,0xfff584,0x965e34,0xffe944,0xfffed8].entries()){
      const r=[.46,.405,.347,.285,.197,.136][i]*(ground?1.15:.87)
      const disk=new T.CircleGeometry(r,ground?16:4)
      if(ground)disk.rotateX(-Math.PI/2)
      glyphs.push(piece(disk,color,ground?-.91:0,ground?.026+i*.008:height*.52,ground?0:face+.085+i*.008))
    }
  }
  const whole=batch(chunks),target=batch(glyphs),debris=batch(rubble)
  root.add(whole,target,debris)
  function update(broken:boolean,time:number){
    whole.visible=target.visible=!broken
    debris.visible=broken
    target.material.color.setScalar(1.18+.3*Math.sin(4.5*time))
  }
  return {root,update}
}

// One batched strip from the hooves to the locked target. Keep the
// directional pattern readable with all motion and particles disabled.
function chargePath(){
  const marks:T.Mesh[]=[]
  for(const [y,width,color] of [[0,.53,0x441936],[.006,.28,0xfe6142]]){
    const rail=new T.PlaneGeometry(1,width).rotateX(-Math.PI/2)
    marks.push(piece(rail,color,.5,y,0))
  }
  for(let i=1;i<=5;i++){
    for(const [y,w,h,color] of [[.012,.095,.55,0x3a1832],[.02,.069,.41,0xffffd8]]){
      const arrow=new T.Shape()
      arrow.moveTo(0,0)
      arrow.lineTo(-w,h)
      arrow.lineTo(-w*.48,h)
      arrow.lineTo(w*.52,0)
      arrow.lineTo(-w*.48,-h)
      arrow.lineTo(-w,-h)
      const mark=new T.ShapeGeometry(arrow).rotateX(-Math.PI/2)
      marks.push(piece(mark,color,i/6,y,0))
    }
  }
  return batch(marks)
}

export function ramScene(walls=true){
  const root=new T.Group(),ramModel=new T.Group()
  const main=walls?wall(7.5,0,4,2.1):undefined, side=walls?wall(5.3,-1.5,1.2,1.65):undefined
  const back=[
    stone(0x494e63,-.13,.57,0,.66,.42,.39,1),
    stone(0xa19fa8,-.63,.75,0,.23,.18,.16),
    stone(0x84879c,.19,.72,0,.43,.48,.46,1)]
  const crown=[
    stone(0x444259,.11,.06,0,.423,.39,.35,1),
    stone(0x776979,.408,-.085,0,.211,.196,.26,1),
    stone(0x312e40,.493,-.076,0,.129,.133,.219),
    stone(0xffd553,.32,.308,0,.111,.172,.146)]
  const feet:T.Mesh[][]=[[],[]]
  for(const sign of [-1,1]){
    for(let i=0;i<3;i++)back.push(stone(i%2?0x898fa2:0xaaaabc,-.47+i*.24,.79,sign*.213,.26,.239,.22))
    crown.push(stone(0xffb324,.386,.076,sign*.295,.134,.119,.085,1),
      stone(0xffffa1,.418,.085,sign*.336,.088,.09,.073,1),
      stone(0x464452,.301,.218,sign*.237,.153,.072,.113))
    function horn(t:number):Point{
      const a=t*6.4-.14,r=.366-.279*t
      return [-.081+r*Math.cos(a),.13+r*Math.sin(a),sign*(.269+.279*t)]
    }
    for(let i=0;i<18;i++){
      const color=i>14?0xffed99:i%3===0?0x8b6543:0xe5bd77
      crown.push(segment(color,horn(i/18),horn((i+1)/18),.142-i*.007,.142-(i+1)*.007))
    }
    for(const front of [-1,1]){
      const pair=feet[front===sign?1:0]
      const x=front*.325-.1
      pair.push(stone(0x57576d,x,.344,sign*.22,.164,.24,.138),
        stone(0x373348,x,.12,sign*.22,.157,.173,.147))
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<4;i++){
      const u=-.56+i*.225
      back.push(segment(walls?0xf6b952:0x7ddfe7,[u,.83,sign*.314],[u+.106,.65,sign*.443],.048,.018))
      back.push(segment(0x34213a,[u+.106,.65,sign*.443],[u+.198,.77,sign*.392],.046,.019))
    }
    crown.push(segment(0x403043,[.035,.295,sign*.17],[-.13,.49,sign*.34],.09,.014))
    crown.push(stone(0x2f1934,.459,.084,sign*.383,.03,.046,.051))
  }
  const body=batch(back),head=batch(crown),legs=feet.map(batch)
  const shadow=piece(new T.CircleGeometry(1,14).rotateX(-Math.PI/2),0x21152f,0,.031,0)
  shadow.scale.set(.84,1,.433)
  shadow.material.transparent=true
  shadow.material.depthWrite=false
  shadow.material.opacity=.49
  ramModel.add(body,head,shadow,...legs)
  const path=chargePath()
  const dust=new T.InstancedMesh(new T.IcosahedronGeometry(),new T.MeshBasicMaterial({color:0xffdea0}),12)
  const puff=new T.Matrix4()
  ramModel.add(dust)
  root.add(ramModel,path)
  if(main && side)root.add(main.root,side.root)
  function update(ram:Ram,time:number,reduced=false){
    if(reduced)time=0
    main?.update(ram.broken,time)
    side?.update(ram.secret,time)
    ramModel.position.set(ram.x,0,ram.z)
    const winding=ram.phase==='windup',running=ram.phase==='charge'||ram.phase==='return'
    if(winding || running){
      const dx=ram.target.x-ram.x,dz=ram.target.z-ram.z
      if(Math.hypot(dx,dz)>.15)ramModel.rotation.y=-Math.atan2(dz,dx)
    }else ramModel.rotation.y=0
    path.visible=ram.threatening
    dust.visible=winding && !reduced
    if(path.visible){
      path.position.set(ram.x,.115,ram.z)
      path.rotation.y=ramModel.rotation.y
      path.scale.x=Math.hypot(ram.target.x-ram.x,ram.target.z-ram.z)
    }
    if(dust.visible){
      ramModel.position.x+=.064*Math.sin(time*51)
      for(let i=0;i<dust.count;i++){
        const age=(time*1.7+i*.37)%1
        const r=.135*Math.sin(Math.PI*age)
        puff.makeScale(r,r*.75,r).setPosition(-.38-age*(.61+i*.05),.065+age*.53,(i%2?1:-1)*(.24+age*.38))
        dust.setMatrixAt(i,puff)
      }
      dust.instanceMatrix.needsUpdate=true
    }
    const stride=running?Math.sin(time*(ram.phase==='charge'?28:16)):0
    const lift=running?Math.abs(stride)*.088:.023*Math.sin(time*3.5)
    body.position.y=winding?-.15:lift
    body.rotation.z=winding?-.14:stride*.04
    head.position.set(.402+(dust.visible?.04*Math.sin(time*42):0),winding?.514:.868+lift,0)
    head.rotation.z=winding?-.59:running?-.35:-.08
    head.material.color.setScalar(winding?1.35+(reduced?0:.19*Math.cos(time*7)):1)
    for(const [i,pair] of legs.entries()){
      const step=i?stride:-stride
      pair.position.set(step*.17,Math.max(0,step)*.148,0)
      pair.scale.y=winding?.7:1
    }
  }
  return {root,update}
}
