import {bank,mirror,pos,route} from './types'

const crown=pos(51,-4.9,4.8)
export const tree=route({
  id:'meadow-7',number:7,
  lands:[bank(-2,6),bank(7,12,4,2.4),bank(17,29,6,2.4),bank(34,42,5,2.4),
    bank(48,61,5,2.4),bank(49.6,52.4,2.4,4.8,-4.9)],
  buds:[],clouds:[],
  checkpoints:[pos(0),pos(18.5,0,2.4),pos(35.4,0,2.4),pos(49.3,0,2.4)],
  exitPoint:pos(57,0,2.4),secret:crown,flower:crown,
  puzzle:{
    heart:pos(57,0,2.4),
    springs:[pos(4.7),pos(51,-1.65,2.4)],
    ice:[bank(36.3,40.8,4.95,2.4)],
    steps:[
      {root:1,socket:pos(10.8,0,2.4),bridge:{from:pos(12,0,2.4),to:pos(17,0,2.4),kind:'vine'}},
      {root:2,socket:pos(20,0,2.4),circuit:{mirrors:[mirror(23,0,3,2.4),mirror(23,2,1,2.4)],
        receiver:pos(26,2,2.4)},bridge:{from:pos(29,0,2.4),to:pos(34,0,2.4),kind:'prism'}},
      {root:3,socket:pos(40.2,0,2.4),wall:pos(41.35,0,2.4),
        bridge:{from:pos(42,0,2.4),to:pos(48,0,2.4),kind:'vine'}}
    ]
  }
})
